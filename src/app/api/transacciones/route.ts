import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { productoId, vendedorId, cantidad, tipo, parametros } = body;

    console.log('Request body:', body);

    if (!productoId || !vendedorId || cantidad === undefined || cantidad === null || !tipo) {
      return NextResponse.json({ error: 'Faltan datos requeridos' }, { status: 400 });
    }

    await query('BEGIN');

    try {
      const productoResult = await query(
        'SELECT tiene_parametros, cantidad as stock_actual FROM productos WHERE id = $1',
        [productoId]
      );

      if (productoResult.rows.length === 0) {
        throw new Error('Producto no encontrado');
      }

      const { tiene_parametros, stock_actual } = productoResult.rows[0];

      // Validación de parámetros
      if (tiene_parametros) {
        if (!parametros || !Array.isArray(parametros) || parametros.length === 0) {
          throw new Error('Este producto requiere parámetros. Por favor, especifique los parámetros.');
        }

        console.log('Parámetros recibidos:', parametros);

        // Calcular la cantidad total a descontar del stock principal
        const cantidadTotalParametros = parametros.reduce((sum, param) => sum + param.cantidad, 0);

        // Validar stock principal
        if (stock_actual < cantidadTotalParametros) {
          throw new Error('Stock total insuficiente');
        }

        // Actualizar stock principal
        await query(
          'UPDATE productos SET cantidad = cantidad - $1 WHERE id = $2',
          [cantidadTotalParametros, productoId]
        );
      } else {
        if (stock_actual < cantidad) {
          throw new Error('Stock insuficiente');
        }

        await query(
          'UPDATE productos SET cantidad = cantidad - $1 WHERE id = $2',
          [cantidad, productoId]
        );
      }

      // Registrar la transacción
      const productResult = await query('SELECT precio FROM productos WHERE id = $1', [productoId]);
      const productPrice = productResult.rows[0]?.precio;

      const transactionResult = await query(
        'INSERT INTO transacciones (producto, cantidad, tipo, desde, hacia, fecha, precio) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
        [productoId, cantidad, tipo, 1, vendedorId, new Date(), productPrice]
      );

      const transaccionId = transactionResult.rows[0].id;

      // Registrar los parámetros de la transacción
      if (tiene_parametros && parametros && parametros.length > 0) {
        for (const param of parametros) {
          await query(
            `INSERT INTO transaccion_parametros (transaccion_id, nombre, cantidad) 
             VALUES ($1, $2, $3)`,
            [transaccionId, param.nombre, param.cantidad]
          );
        }
      }

      if (!productPrice) {
        throw new Error('No se pudo obtener el precio del producto');
      }

      await query(
        `INSERT INTO usuario_productos (usuario_id, producto_id, cantidad, precio, vigencia_inicio, vigencia_fin) 
         VALUES ($1, $2, $3, $4, NOW(), NULL) 
         ON CONFLICT (usuario_id, producto_id) 
         DO UPDATE SET 
           cantidad = usuario_productos.cantidad + $3, 
           precio = $4,
           vigencia_inicio = CASE 
             WHEN usuario_productos.cantidad <= 0 THEN NOW() 
             ELSE COALESCE(usuario_productos.vigencia_inicio, NOW()) 
           END,
           vigencia_fin = NULL`,
        [vendedorId, productoId, cantidad, productPrice]
      );

      // Actualizar parámetros del usuario
      if (tiene_parametros && parametros && parametros.length > 0) {
        for (const param of parametros) {
          // Actualizar stock de parámetros
          await query(
            'UPDATE producto_parametros SET cantidad = cantidad - $1 WHERE producto_id = $2 AND nombre = $3',
            [param.cantidad, productoId, param.nombre]
          );

          // Actualizar parámetros del usuario
          await query(
            `INSERT INTO usuario_producto_parametros (usuario_id, producto_id, nombre, cantidad)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (usuario_id, producto_id, nombre)
            DO UPDATE SET cantidad = usuario_producto_parametros.cantidad + $4`,
            [vendedorId, productoId, param.nombre, param.cantidad]
          );
        }
      }

      // Si el destino es un Vendedor, registrar/iniciar vigencia
      try {
        const esVendedorRes = await query(`SELECT rol FROM usuarios WHERE id = $1`, [vendedorId]);
        if (esVendedorRes.rows.length > 0 && esVendedorRes.rows[0].rol === 'Vendedor') {
          await query(
            `INSERT INTO vigencias_productos (usuario_id, producto_id, cantidad_inicial, fecha_inicio, estado)
             VALUES ($1, $2, $3, NOW(), 'activa')`,
            [vendedorId, productoId, cantidad]
          );
        }
      } catch (vigErr) {
        console.warn('Advertencia al registrar vigencia:', vigErr);
      }

      await query('COMMIT');

      return NextResponse.json({
        message: 'Producto entregado exitosamente',
        transaction: transactionResult.rows[0]
      });

    } catch (error) {
      await query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json({ error: 'Error al entregar producto', details: error.message }, { status: 500 });
    } else {
      return NextResponse.json({ error: 'Error desconocido al entregar producto' }, { status: 500 });
    }
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const vendedorId = searchParams.get('vendedorId');
  const productoId = searchParams.get('productoId');
  const limitParam = searchParams.get('limit');
  const loadAll = limitParam === 'all';
  const limit = loadAll ? null : Math.min(Math.max(parseInt(limitParam || '100', 10) || 100, 1), 500);

  try {
    let whereClause = '';
    const params: any[] = [];

    if (productoId) {
      params.push(productoId);
      whereClause = `WHERE t.producto = $${params.length}`;
      if (vendedorId) {
        params.push(vendedorId);
        whereClause += ` AND (t.hacia = $${params.length} OR t.desde = $${params.length})`;
      }
    } else if (vendedorId) {
      params.push(vendedorId);
      whereClause = `WHERE t.hacia = $${params.length} OR t.desde = $${params.length}`;
    }

    let limitClause = '';
    if (limit !== null) {
      params.push(limit);
      limitClause = `LIMIT $${params.length}`;
    }

    // Consulta única con subconsulta json_agg para evitar N+1 queries sobre transaccion_parametros
    const sql = `
      SELECT 
        t.id, 
        p.nombre as producto, 
        t.cantidad, 
        t.tipo, 
        t.desde, 
        t.hacia, 
        t.fecha, 
        t.precio, 
        p.tiene_parametros,
        t.producto as producto_id,
        CASE 
          WHEN p.tiene_parametros THEN
            COALESCE(
              (
                SELECT json_agg(
                  json_build_object(
                    'nombre', tp.nombre,
                    'cantidad', tp.cantidad
                  )
                )
                FROM transaccion_parametros tp
                WHERE tp.transaccion_id = t.id
              ),
              '[]'::json
            )
          ELSE NULL
        END as parametros
      FROM transacciones t 
      JOIN productos p ON t.producto = p.id 
      ${whereClause}
      ORDER BY t.fecha DESC
      ${limitClause}
    `;

    const transaccionesResult = await query(sql, params);

    const transaccionesConParametros = transaccionesResult.rows.map((t) => {
      if (t.tiene_parametros) {
        return {
          ...t,
          parametros: t.parametros || []
        };
      }
      const { parametros, ...rest } = t;
      return rest;
    });

    return NextResponse.json(transaccionesConParametros);
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json(
        { error: 'Error al obtener transacciones', details: error.message },
        { status: 500 }
      );
    } else {
      return NextResponse.json(
        { error: 'Error desconocido al obtener transacciones' },
        { status: 500 }
      );
    }
  }
}
