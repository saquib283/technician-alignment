import swaggerJsdoc from 'swagger-jsdoc';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Mystery Rooms API',
      version: '1.0.0',
      description: 'API documentation for external integrations (Mobile Apps, CRM, Vendor Systems)',
    },
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'API Key',
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: ['app/api/**/*.ts'], // files containing annotations as above
};

export const getApiDocs = async () => {
  const spec = swaggerJsdoc(options);
  return spec;
};
