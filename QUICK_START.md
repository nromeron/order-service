# 🚀 Quick Start - Order Service

## ⚡ Opción 1: Docker Compose (MÁS RÁPIDO)

```bash
# 1. Levantar TODO (MongoDB + Kafka + Service)
docker-compose up -d

# 2. Ver logs en tiempo real
docker-compose logs -f order-service

# 3. Probar el servicio
curl http://localhost:3001/health
```

**¡Listo!** El servicio estará corriendo en `http://localhost:3001`

---

## 🛠️ Opción 2: Manual (Desarrollo)

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar .env
cp .env.example .env

# 3. Editar .env con tus valores:
#    MONGODB_URI=mongodb://localhost:27017/biostock-orders
#    KAFKA_BROKERS=localhost:9092

# 4. Asegurar MongoDB corriendo
docker run -d -p 27017:27017 --name mongo mongo:7.0

# 5. Asegurar Kafka corriendo (ver README completo)

# 6. Ejecutar en desarrollo
npm run dev
```

---

## 📝 Crear Primera Orden

```bash
# POST /order
curl -X POST http://localhost:3001/order \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer fake-token-for-dev" \
  -d '{
    "userId": "3b87d93f-80aa-4ba7-a7f7-7e4e9314cb6e",
    "orderFee": 10.50,
    "orderItems": [
      {
        "productId": "a67bb218-8d30-4aab-9d8f-9e6f4f6f89c1",
        "productTitle": "Guantes Nitrilo",
        "quantity": 100,
        "unitPrice": 0.50
      }
    ]
  }'
```

**Respuesta esperada:**
```json
{
  "status": "SUCCESS",
  "message": "Order created",
  "data": {
    "id": "67b4e7a8f4c2a15d9d7c9123",
    ...
  }
}
```

---

## 🔍 Ver Orden Creada

```bash
# GET /order/:id
curl http://localhost:3001/order/67b4e7a8f4c2a15d9d7c9123
```

---

## 📊 Ver Todas las Órdenes de un Usuario

```bash
# GET /order/user/:userId
curl "http://localhost:3001/order/user/3b87d93f-80aa-4ba7-a7f7-7e4e9314cb6e?status=PENDING&page=1&limit=10"
```

---

## 🛑 Detener Todo

```bash
docker-compose down
```

---

## 📖 Ver Documentación Completa

Consulta `README.md` para:
- Arquitectura completa
- Eventos Kafka
- Deploy en AWS
- Testing
- Troubleshooting
