# Order Service - BioStock Systems

Microservicio de gestión de órdenes para la plataforma BioStock Systems. Implementado con Node.js, Express, MongoDB y Kafka.

## 📋 Características

- ✅ API REST para gestión de órdenes
- ✅ Persistencia en MongoDB (NoSQL)
- ✅ Publicación de eventos `OrderCreated` a Kafka
- ✅ Consumo de eventos `PaymentProcessed` desde Kafka
- ✅ Validación de datos con Joi
- ✅ Logging estructurado con Winston
- ✅ Health checks y métricas
- ✅ Docker ready para ECS Fargate

## 🛠️ Stack Tecnológico

- **Runtime:** Node.js 18+
- **Framework:** Express.js
- **Database:** MongoDB 7.0
- **Message Broker:** Apache Kafka (KafkaJS)
- **Validation:** Joi
- **Logging:** Winston
- **Container:** Docker

## 📦 Instalación

### Opción 1: Desarrollo Local

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno
cp .env.example .env
# Editar .env con tus configuraciones

# 3. Asegurar MongoDB y Kafka corriendo
# (O usar docker-compose para levantarlos)

# 4. Ejecutar en modo desarrollo
npm run dev
```

### Opción 2: Docker Compose (Recomendado)

```bash
# Levantar TODO (MongoDB + Kafka + Order Service)
docker-compose up -d

# Ver logs
docker-compose logs -f order-service

# Detener todo
docker-compose down
```

## 📁 Estructura del Proyecto

```
order-service/
├── src/
│   ├── config/           # Configuraciones
│   │   ├── database.js   # MongoDB connection
│   │   ├── kafka.js      # Kafka client
│   │   └── logger.js     # Winston logger
│   ├── models/           # Modelos de Mongoose
│   │   └── Order.js      # Schema de Order
│   ├── controllers/      # Lógica de negocio
│   │   └── orderController.js
│   ├── routes/           # Rutas de Express
│   │   └── orderRoutes.js
│   ├── services/         # Servicios externos
│   │   ├── kafkaProducer.js   # Publicar eventos
│   │   └── kafkaConsumer.js   # Consumir eventos
│   ├── middleware/       # Middlewares
│   │   ├── auth.js       # JWT validation
│   │   └── errorHandler.js
│   ├── utils/            # Utilidades
│   │   └── validators.js # Joi schemas
│   ├── app.js            # Express app
│   └── server.js         # Entry point
├── tests/                # Tests (Jest)
├── .env.example          # Variables de entorno
├── Dockerfile            # Container definition
├── docker-compose.yml    # Orquestación local
└── package.json
```

## 🔌 API Endpoints

### **POST /order**
Crear nueva orden.

**Request:**
```json
{
  "userId": "3b87d93f-80aa-4ba7-a7f7-7e4e9314cb6e",
  "status": "PENDING",
  "orderDate": "2026-02-18T16:30:00Z",
  "orderFee": 10.50,
  "orderItems": [
    {
      "productId": "a67bb218-8d30-4aab-9d8f-9e6f4f6f89c1",
      "productTitle": "Guantes Nitrilo",
      "quantity": 100,
      "unitPrice": 0.50,
      "subtotal": 50.00
    }
  ]
}
```

**Response (201):**
```json
{
  "status": "SUCCESS",
  "message": "Order created",
  "data": {
    "id": "67b4e7a8f4c2a15d9d7c9123",
    "userId": "3b87d93f-80aa-4ba7-a7f7-7e4e9314cb6e",
    "status": "PENDING",
    "totalAmount": 60.50,
    "orderItems": [...],
    "createdAt": "2026-02-18T16:30:01Z"
  }
}
```

### **GET /order/:id**
Obtener orden por ID.

**Response (200):**
```json
{
  "status": "SUCCESS",
  "message": "Order retrieved",
  "data": { ... }
}
```

### **GET /order/user/:userId**
Obtener órdenes de un usuario.

**Query Params:**
- `status` (opcional): PENDING, CONFIRMED, etc.
- `page` (opcional): página (default: 1)
- `limit` (opcional): resultados por página (default: 20)

**Response (200):**
```json
{
  "status": "SUCCESS",
  "message": "Orders retrieved",
  "data": [ ... ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "pages": 3
  }
}
```

### **PUT /order/:id/cancel**
Cancelar una orden.

**Response (200):**
```json
{
  "status": "SUCCESS",
  "message": "Order cancelled",
  "data": { ... }
}
```

### **GET /health**
Health check del servicio.

**Response (200):**
```json
{
  "status": "UP",
  "service": "order-service",
  "timestamp": "2026-02-18T16:30:00Z",
  "uptime": 3600
}
```

## 📡 Kafka Events

### Publica a: `order.events`

#### **OrderCreated**
Se publica cuando se crea una orden nueva.

```json
{
  "eventId": "0f2a6c3d-9f3b-4e70-8cf1-5a1e8d0b7c11",
  "eventType": "OrderCreated",
  "eventVersion": "1.0",
  "occurredAt": "2026-02-18T16:30:01Z",
  "source": "order-service",
  "correlationId": "corr-7c3b6c36-62b7-4d91-9b4c-29bcb9a83577",
  "partitionKey": "67b4e7a8f4c2a15d9d7c9123",
  "payload": {
    "orderId": "67b4e7a8f4c2a15d9d7c9123",
    "userId": "3b87d93f-80aa-4ba7-a7f7-7e4e9314cb6e",
    "status": "PENDING",
    "totalAmount": 60.50,
    "currency": "USD",
    "orderItems": [ ... ],
    "orderDate": "2026-02-18T16:30:00Z",
    "createdAt": "2026-02-18T16:30:01Z"
  },
  "metadata": {
    "schema": "com.biostock.order.OrderCreated.v1",
    "contentType": "application/json"
  }
}
```

#### **OrderUpdated**
Se publica cuando el Payment Service procesa el pago.

```json
{
  "eventId": "...",
  "eventType": "OrderUpdated",
  "eventVersion": "1.0",
  "occurredAt": "2026-02-18T18:25:15Z",
  "source": "order-service",
  "correlationId": "corr-7c3b6c36-62b7-4d91-9b4c-29bcb9a83577",
  "partitionKey": "67b4e7a8f4c2a15d9d7c9123",
  "payload": {
    "orderId": "67b4e7a8f4c2a15d9d7c9123",
    "userId": "3b87d93f-80aa-4ba7-a7f7-7e4e9314cb6e",
    "status": "CONFIRMED",
    "paymentInfo": {
      "paymentId": "2f5bc0cf-86c6-4aa0-a951-409be3e4e7d4",
      "isPaid": true,
      "paymentStatus": "COMPLETED"
    },
    "updatedAt": "2026-02-18T18:25:15Z"
  }
}
```

### Consume de: `payment.events`

#### **PaymentProcessed**
Actualiza la orden a `CONFIRMED` cuando el pago es exitoso.

#### **PaymentFailed**
Marca la orden como `PAYMENT_FAILED` si el pago falla.

## 🗄️ Modelo de Datos (MongoDB)

```javascript
{
  "_id": ObjectId("67b4e7a8f4c2a15d9d7c9123"),
  "userId": "3b87d93f-80aa-4ba7-a7f7-7e4e9314cb6e",
  "status": "PENDING",
  "orderDate": ISODate("2026-02-18T16:30:00Z"),
  "orderFee": 10.50,
  "totalAmount": 60.50,
  "orderItems": [
    {
      "productId": "a67bb218-8d30-4aab-9d8f-9e6f4f6f89c1",
      "productTitle": "Guantes Nitrilo",
      "quantity": 100,
      "unitPrice": 0.50,
      "subtotal": 50.00
    }
  ],
  "paymentInfo": {
    "paymentId": null,
    "isPaid": false,
    "paymentStatus": "NOT_STARTED"
  },
  "createdAt": ISODate("2026-02-18T16:30:01Z"),
  "updatedAt": ISODate("2026-02-18T16:30:01Z")
}
```

**Índices:**
- `{ userId: 1, createdAt: -1 }` - Búsquedas por usuario
- `{ status: 1, createdAt: -1 }` - Filtrado por estado

## 🐳 Deploy en AWS

### ECS Fargate

```bash
# 1. Build de imagen
docker build -t order-service:1.0.0 .

# 2. Tag para ECR
docker tag order-service:1.0.0 <aws-account-id>.dkr.ecr.us-east-1.amazonaws.com/order-service:1.0.0

# 3. Push a ECR
docker push <aws-account-id>.dkr.ecr.us-east-1.amazonaws.com/order-service:1.0.0

# 4. Crear task definition en ECS
# 5. Configurar service con ALB
```

### Variables de Entorno en AWS

- `MONGODB_URI` → Amazon DocumentDB endpoint
- `KAFKA_BROKERS` → Amazon MSK brokers
- `JWT_SECRET` → Desde AWS Secrets Manager
- `AWS_REGION` → us-east-1

## 🧪 Testing

```bash
# Ejecutar tests
npm test

# Con coverage
npm test -- --coverage

# Tests específicos
npm test -- orderController.test.js
```

## 📝 Logs

Los logs se escriben en:
- **Consola:** Formato colorizado
- **Archivos (producción):**
  - `logs/combined.log` - Todos los logs
  - `logs/error.log` - Solo errores

Formato JSON estructurado para CloudWatch:
```json
{
  "level": "info",
  "message": "Order created successfully",
  "orderId": "67b4e7a8f4c2a15d9d7c9123",
  "timestamp": "2026-02-18T16:30:01.234Z",
  "service": "order-service"
}
```

## 🔒 Seguridad

- ✅ Helmet.js para headers de seguridad
- ✅ CORS configurado
- ✅ Validación de input con Joi
- ✅ JWT authentication middleware
- ✅ Rate limiting (TODO en producción)
- ✅ MongoDB injection prevention (Mongoose)

## 🆘 Troubleshooting

### MongoDB no conecta
```bash
# Verificar que MongoDB esté corriendo
docker ps | grep mongodb

# Ver logs de MongoDB
docker logs biostock-mongodb
```

### Kafka no conecta
```bash
# Verificar Kafka y Zookeeper
docker ps | grep kafka

# Crear topic manualmente
docker exec -it biostock-kafka kafka-topics --create \
  --topic order.events \
  --bootstrap-server localhost:9092 \
  --partitions 3 \
  --replication-factor 1
```

### No se publican eventos
```bash
# Verificar que el producer esté conectado
# Ver logs del servicio
docker logs biostock-order-service
```

## 👥 Equipo

**Equipo 2d - CBSE 2026-I**
- Nicolas Romero Nino (Order Service)
- Universidad Nacional de Colombia

## 📄 Licencia

Proyecto académico para Cloud-Based Software Engineering 2026-I.
