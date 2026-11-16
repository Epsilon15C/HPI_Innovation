-- Eliminar tablas y secuencias de compras, ofertas, cotizaciones y órdenes de trabajo
DROP TABLE IF EXISTS local_hpi.supplier_offers CASCADE;
DROP TABLE IF EXISTS local_hpi.supplier_offer_versions CASCADE;
DROP TABLE IF EXISTS local_hpi.suppliers CASCADE;
DROP TABLE IF EXISTS local_hpi.purchase_requests CASCADE;
DROP TABLE IF EXISTS local_hpi.purchase_request_versions CASCADE;
DROP TABLE IF EXISTS local_hpi.quotation_numbers CASCADE;
DROP SEQUENCE IF EXISTS local_hpi.quotation_number_seq CASCADE;
DROP TABLE IF EXISTS local_hpi.work_orders CASCADE;
