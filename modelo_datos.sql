-- Modelo de datos de la app de almacén (PostgreSQL)

create table usuario (
  id serial primary key,
  nombre text not null,
  rol text not null check (rol in ('almacen','calidad','oficina','responsable'))
);

create table proveedor (id serial primary key, nombre text not null);

create table cliente (
  id serial primary key,
  nombre text not null,
  pais_iso char(2) not null,          -- país del cliente, no siempre el destino final
  ciudad text,
  lat numeric,
  lon numeric
);

create table producto (
  id serial primary key,
  nombre text not null,
  tipo text not null check (tipo in ('materia_prima','envase','terminado')),
  codigo text not null check (codigo ~ '^[A-Z0-9]{2,5}$'),   -- abreviatura para la etiqueta: MEJ, LAT
  unidad text not null check (unidad in ('ud','kg','l')),
  stock_minimo numeric,
  stock_objetivo numeric check (stock_objetivo >= stock_minimo),   -- hasta dónde se rellena al pedir
  peso_objetivo_g numeric,            -- los dos solo en producto terminado
  tolerancia_pct numeric check (tolerancia_pct > 0),
  unique (tipo, codigo)
);

create table coste_producto (         -- histórico, para no falsear márgenes pasados
  producto_id int not null references producto,
  desde date not null,
  coste_eur numeric not null check (coste_eur >= 0),
  primary key (producto_id, desde)
);

create table ubicacion (id serial primary key, codigo text unique not null, zona text not null);

create table lote (
  id serial primary key,
  producto_id int not null references producto,
  codigo text not null,
  fabricado_el date,                  -- vacío si es comprado
  caducidad date,
  estado text not null default 'libre' check (estado in ('libre','retenido','bloqueado')),
  unique (producto_id, codigo)
);

create table compra (                 -- a quién se compra cada material y en qué cantidades
  producto_id int not null references producto,
  proveedor_id int not null references proveedor,
  multiplo numeric not null default 1 check (multiplo > 0),
  cantidad_habitual numeric check (cantidad_habitual > 0),   -- vacío si no va en el pedido habitual
  primary key (producto_id, proveedor_id)
);

create table pedido (
  id serial primary key,
  proveedor_id int not null references proveedor,
  estado text not null default 'borrador' check (estado in ('borrador','pedido','recibido','cancelado')),
  usuario_id int not null references usuario,
  creado_en timestamptz not null default now()
);

create table pedido_linea (
  pedido_id int not null references pedido,
  producto_id int not null references producto,
  cantidad numeric not null check (cantidad > 0),
  primary key (pedido_id, producto_id)
);

create table albaran (
  id serial primary key,
  proveedor_id int not null references proveedor,
  pedido_id int references pedido,    -- vacío si llega sin pedido
  numero text not null,
  fecha date not null,
  estado text not null default 'borrador' check (estado in ('borrador','confirmado')),
  unique (proveedor_id, numero)
);

create table albaran_linea (
  id serial primary key,
  albaran_id int not null references albaran,
  producto_id int not null references producto,
  cantidad_albaran numeric not null check (cantidad_albaran >= 0),
  cantidad_recibida numeric not null check (cantidad_recibida >= 0),
  temperatura_c numeric,
  aceptada boolean not null default true,
  motivo_rechazo text,
  lote_id int references lote,        -- vacío si se rechaza
  check (aceptada or motivo_rechazo is not null)
);

create table bulto (                  -- palet o caja; el QR solo lleva este código
  id serial primary key,
  qr text unique not null,
  lote_id int not null references lote,
  ubicacion_asignada_id int not null references ubicacion,   -- su sitio, el que va impreso
  ubicacion_id int references ubicacion                      -- dónde está ahora
);

create table movimiento (             -- no se edita ni se borra: se corrige con un ajuste
  id uuid primary key,                -- lo genera el móvil, para funcionar sin conexión
  bulto_id int not null references bulto,
  tipo text not null,
  cantidad numeric not null,
  ubicacion_id int references ubicacion,
  motivo text,
  usuario_id int not null references usuario,
  creado_en timestamptz not null,
  recibido_en timestamptz not null default now(),
  check (
    (tipo in ('entrada','produccion') and cantidad > 0)
    or (tipo in ('consumo','merma','expedicion') and cantidad < 0)
    or (tipo = 'ajuste' and cantidad <> 0 and motivo is not null)
    or (tipo = 'traslado' and cantidad = 0 and ubicacion_id is not null)
  )
);
create index on movimiento (bulto_id);

create table consumo_produccion (     -- de qué lotes sale cada lote fabricado
  lote_fabricado_id int not null references lote,
  movimiento_id uuid not null references movimiento,
  primary key (lote_fabricado_id, movimiento_id)
);

create table pesaje (
  id uuid primary key,
  lote_id int not null references lote,
  usuario_id int not null references usuario,
  creado_en timestamptz not null
);

create table pesaje_lata (
  pesaje_id uuid not null references pesaje,
  orden int not null,
  peso_g numeric not null check (peso_g > 0),
  primary key (pesaje_id, orden)
);

create table recuento (
  id uuid primary key,
  bulto_id int not null references bulto,
  cantidad_contada numeric not null check (cantidad_contada >= 0),
  cantidad_esperada numeric,          -- la calcula el servidor al sincronizar
  usuario_id int not null references usuario,
  creado_en timestamptz not null,
  ajuste_id uuid references movimiento
);

create table envio (
  id serial primary key,
  cliente_id int not null references cliente,
  numero_albaran text unique not null,
  fecha date not null,
  transporte text check (transporte in ('camion','barco','avion'))
);

create table envio_linea (
  envio_id int not null references envio,
  movimiento_id uuid primary key references movimiento,
  precio_eur numeric not null check (precio_eur >= 0)   -- por unidad
);

create view stock as
  select bulto_id, sum(cantidad) as cantidad
  from movimiento
  group by bulto_id;

create view etiqueta as               -- lo que se lee debajo del QR: A-02 y ENV-LAT
  select b.id as bulto_id, b.qr, u.codigo as sitio,
         case p.tipo when 'materia_prima' then 'MP' when 'envase' then 'ENV' else 'PT' end || '-' || p.codigo as producto
  from bulto b
  join ubicacion u on u.id = b.ubicacion_asignada_id
  join lote l on l.id = b.lote_id
  join producto p on p.id = l.producto_id;

create view por_pedir as              -- lo que propone la pantalla de pedidos, contando lo que ya viene
  with hay as (
    select l.producto_id, sum(s.cantidad) as cantidad
    from stock s
    join bulto b on b.id = s.bulto_id
    join lote l on l.id = b.lote_id
    group by l.producto_id
  ), viene as (
    select pl.producto_id, sum(pl.cantidad) as cantidad
    from pedido_linea pl
    join pedido pe on pe.id = pl.pedido_id
    where pe.estado = 'pedido'
    group by pl.producto_id
  )
  select p.id as producto_id, c.proveedor_id, coalesce(h.cantidad, 0) as hay, coalesce(v.cantidad, 0) as en_camino,
         ceil((p.stock_objetivo - coalesce(h.cantidad, 0) - coalesce(v.cantidad, 0)) / c.multiplo) * c.multiplo as propuesta
  from producto p
  join compra c on c.producto_id = p.id
  left join hay h on h.producto_id = p.id
  left join viene v on v.producto_id = p.id
  where coalesce(h.cantidad, 0) + coalesce(v.cantidad, 0) < p.stock_minimo * 1.25;

create view bajo_minimo as
  select p.id, p.nombre, p.stock_minimo, coalesce(sum(s.cantidad), 0) as cantidad
  from producto p
  left join lote l on l.producto_id = p.id
  left join bulto b on b.lote_id = l.id
  left join stock s on s.bulto_id = b.id
  where p.stock_minimo is not null
  group by p.id, p.nombre, p.stock_minimo
  having coalesce(sum(s.cantidad), 0) < p.stock_minimo;

create view lote_fuera_de_margen as
  select l.id, l.codigo, avg(pl.peso_g) as media_g,
         count(*) filter (where abs(pl.peso_g - p.peso_objetivo_g) > p.peso_objetivo_g * p.tolerancia_pct / 100) as latas_fuera
  from lote l
  join producto p on p.id = l.producto_id
  join pesaje pe on pe.lote_id = l.id
  join pesaje_lata pl on pl.pesaje_id = pe.id
  group by l.id, l.codigo, p.peso_objetivo_g, p.tolerancia_pct
  having abs(avg(pl.peso_g) - p.peso_objetivo_g) > p.peso_objetivo_g * p.tolerancia_pct / 100
      or count(*) filter (where abs(pl.peso_g - p.peso_objetivo_g) > p.peso_objetivo_g * p.tolerancia_pct / 100) > 0;

create view venta as                  -- de aquí salen el mapa, los días y la rentabilidad
  select e.fecha, c.id as cliente_id, c.pais_iso, p.id as producto_id, l.id as lote_id,
         -m.cantidad as unidades,
         -m.cantidad * el.precio_eur as importe_eur,
         -m.cantidad * (el.precio_eur - cp.coste_eur) as margen_eur
  from envio_linea el
  join envio e on e.id = el.envio_id
  join cliente c on c.id = e.cliente_id
  join movimiento m on m.id = el.movimiento_id
  join bulto b on b.id = m.bulto_id
  join lote l on l.id = b.lote_id
  join producto p on p.id = l.producto_id
  left join lateral (
    select coste_eur from coste_producto
    where producto_id = p.id and desde <= e.fecha
    order by desde desc limit 1
  ) cp on true;
