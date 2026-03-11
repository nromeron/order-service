const { SNSClient } = require('@aws-sdk/client-sns');
const logger = require('./logger');

// Configuración para desarrollo local con LocalStack
// o producción con credenciales reales
const snsClient = new SNSClient({
  region: process.env.AWS_REGION || 'us-east-1',
  
  // Para desarrollo local (opcional - LocalStack)
  ...(process.env.NODE_ENV === 'development' && process.env.LOCALSTACK_ENDPOINT && {
    endpoint: process.env.LOCALSTACK_ENDPOINT,
    credentials: {
      accessKeyId: 'test',
      secretAccessKey: 'test'
    }
  })
});

logger.info('SNS Client configured', {
  region: process.env.AWS_REGION || 'us-east-1',
  endpoint: process.env.LOCALSTACK_ENDPOINT || 'AWS'
});

module.exports = snsClient;
