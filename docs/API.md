# Virtual Fitting Room API Documentation

## Overview

The Virtual Fitting Room REST API provides comprehensive endpoints for user management, avatar creation, body measurements, clothing catalog access, and AI-powered fit analysis. The API follows RESTful principles and returns JSON responses.

**Base URL**: `https://api.virtual-fitting-room.com` (Production)  
**Base URL**: `http://localhost:3002` (Development)

## Authentication

The API uses JWT (JSON Web Tokens) for authentication. Include the token in the Authorization header for protected endpoints.

### Headers
```http
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

### Token Lifecycle
- **Expiration**: 7 days
- **Refresh**: Automatic refresh on valid requests
- **Storage**: Client-side secure storage recommended

## Rate Limiting

- **Rate Limit**: 100 requests per minute per IP
- **Headers**: 
  - `X-RateLimit-Limit`: Request limit
  - `X-RateLimit-Remaining`: Remaining requests
  - `X-RateLimit-Reset`: Reset timestamp

## Error Handling

### Error Response Format
```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE",
  "details": {
    "field": "validation error details"
  }
}
```

### HTTP Status Codes
- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `409` - Conflict
- `422` - Validation Error
- `429` - Rate Limit Exceeded
- `500` - Internal Server Error

## Endpoints

## User Management

### Register User

Create a new user account.

**Endpoint**: `POST /api/v1/users/register`

**Request Body**:
```json
{
  "email": "user@example.com",
  "password": "password123",
  "firstName": "John",
  "lastName": "Doe"
}
```

**Response**: `201 Created`
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user_123",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "role": "user",
      "createdAt": "2024-01-15T10:30:00Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  },
  "message": "User registered successfully"
}
```

**Validation Rules**:
- `email`: Valid email format, unique
- `password`: Minimum 8 characters
- `firstName`: Required, 1-50 characters
- `lastName`: Required, 1-50 characters

**Example**:
```bash
curl -X POST http://localhost:3002/api/v1/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "firstName": "Test",
    "lastName": "User"
  }'
```

### Login User

Authenticate user and receive JWT token.

**Endpoint**: `POST /api/v1/users/login`

**Request Body**:
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response**: `200 OK`
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user_123",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "role": "user"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  },
  "message": "Login successful"
}
```

**Example**:
```bash
curl -X POST http://localhost:3002/api/v1/users/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

## Avatar Management

### Create Avatar

Create a new avatar from body measurements.

**Endpoint**: `POST /api/v1/avatars`  
**Authentication**: Required

**Request Body**:
```json
{
  "measurements": {
    "height": 170,
    "chest": 90,
    "waist": 80,
    "hips": 95,
    "shoulderWidth": 45,
    "armLength": 60,
    "legLength": 85,
    "timestamp": "2024-01-15T10:30:00Z",
    "scanId": "scan_123456"
  },
  "privacy": {
    "shareData": false,
    "analytics": true
  },
  "metadata": {
    "scanMethod": "lidar",
    "deviceType": "iPhone 14 Pro",
    "appVersion": "1.0.0"
  }
}
```

**Response**: `201 Created`
```json
{
  "success": true,
  "data": {
    "id": "avatar_456",
    "userId": "user_123",
    "measurements": {
      "height": 170,
      "chest": 90,
      "waist": 80,
      "hips": 95,
      "shoulderWidth": 45,
      "armLength": 60,
      "legLength": 85,
      "timestamp": "2024-01-15T10:30:00Z",
      "scanId": "scan_123456"
    },
    "privacy": {
      "shareData": false,
      "analytics": true
    },
    "metadata": {
      "scanMethod": "lidar",
      "deviceType": "iPhone 14 Pro",
      "appVersion": "1.0.0"
    },
    "isActive": true,
    "createdAt": "2024-01-15T10:30:00Z"
  },
  "message": "Avatar created successfully"
}
```

**Validation Rules**:
- `height`: 120-250 cm
- `chest`: 60-150 cm
- `waist`: 50-140 cm
- `hips`: 60-160 cm
- `shoulderWidth`: 25-70 cm
- `armLength`: 40-80 cm
- `legLength`: 60-120 cm

**Example**:
```bash
curl -X POST http://localhost:3002/api/v1/avatars \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "measurements": {
      "height": 175,
      "chest": 95,
      "waist": 85,
      "hips": 100,
      "shoulderWidth": 48,
      "armLength": 65,
      "legLength": 90,
      "timestamp": "2024-01-15T10:30:00Z",
      "scanId": "scan_789"
    }
  }'
```

### Get Active Avatar

Retrieve the user's currently active avatar.

**Endpoint**: `GET /api/v1/avatars/active`  
**Authentication**: Required

**Response**: `200 OK`
```json
{
  "success": true,
  "data": {
    "id": "avatar_456",
    "userId": "user_123",
    "measurements": {
      "height": 170,
      "chest": 90,
      "waist": 80,
      "hips": 95,
      "shoulderWidth": 45,
      "armLength": 60,
      "legLength": 85,
      "timestamp": "2024-01-15T10:30:00Z",
      "scanId": "scan_123456"
    },
    "isActive": true,
    "createdAt": "2024-01-15T10:30:00Z"
  }
}
```

**Error Response**: `404 Not Found`
```json
{
  "success": false,
  "error": "No active avatar found"
}
```

**Example**:
```bash
curl -X GET http://localhost:3002/api/v1/avatars/active \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Get All Avatars

Retrieve all avatars for the authenticated user.

**Endpoint**: `GET /api/v1/avatars`  
**Authentication**: Required

**Query Parameters**:
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10, max: 50)

**Response**: `200 OK`
```json
{
  "success": true,
  "data": {
    "avatars": [
      {
        "id": "avatar_456",
        "measurements": {
          "height": 170,
          "chest": 90,
          "waist": 80,
          "hips": 95
        },
        "isActive": true,
        "createdAt": "2024-01-15T10:30:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 1,
      "pages": 1
    }
  }
}
```

**Example**:
```bash
curl -X GET "http://localhost:3002/api/v1/avatars?page=1&limit=5" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Measurements Management

### Get Measurements

Retrieve body measurements from the active avatar.

**Endpoint**: `GET /api/v1/measurements`  
**Authentication**: Required

**Response**: `200 OK`
```json
{
  "success": true,
  "data": {
    "height": 170,
    "chest": 90,
    "waist": 80,
    "hips": 95,
    "shoulderWidth": 45,
    "armLength": 60,
    "legLength": 85,
    "timestamp": "2024-01-15T10:30:00Z",
    "scanId": "scan_123456"
  }
}
```

**Example**:
```bash
curl -X GET http://localhost:3002/api/v1/measurements \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Update Measurements

Update body measurements for the active avatar.

**Endpoint**: `PUT /api/v1/measurements`  
**Authentication**: Required

**Request Body**:
```json
{
  "height": 172,
  "chest": 92,
  "waist": 82
}
```

**Response**: `200 OK`
```json
{
  "success": true,
  "data": {
    "height": 172,
    "chest": 92,
    "waist": 82,
    "hips": 95,
    "shoulderWidth": 45,
    "armLength": 60,
    "legLength": 85,
    "timestamp": "2024-01-15T11:00:00Z",
    "scanId": "scan_123456"
  },
  "message": "Measurements updated successfully"
}
```

**Example**:
```bash
curl -X PUT http://localhost:3002/api/v1/measurements \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "height": 175,
    "chest": 95
  }'
```

## Clothing Catalog

### Get Clothing Items

Retrieve clothing items from the catalog.

**Endpoint**: `GET /api/v1/clothing`

**Query Parameters**:
- `category`: Filter by category (`shirt`, `pants`, `dress`, `jacket`, `skirt`)
- `brand`: Filter by brand name
- `minPrice`: Minimum price filter
- `maxPrice`: Maximum price filter
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10, max: 50)

**Response**: `200 OK`
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "shirt-001",
        "name": "Classic Cotton T-Shirt",
        "brand": "FashionCo",
        "category": "shirt",
        "sizes": [
          {
            "size": "M",
            "measurements": {
              "chest": 91,
              "waist": 79,
              "length": 69
            },
            "fit": "regular"
          }
        ],
        "meshUrl": "/assets/meshes/tshirt.glb",
        "textureUrl": "/assets/textures/cotton-white.svg",
        "material": {
          "name": "Cotton",
          "elasticity": 0.1,
          "thickness": 0.5,
          "weight": 150,
          "properties": {
            "stretch": false,
            "waterproof": false,
            "breathable": true
          }
        },
        "price": 29.99,
        "description": "Comfortable cotton t-shirt perfect for everyday wear"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 3,
      "pages": 1
    }
  }
}
```

**Example**:
```bash
curl -X GET "http://localhost:3002/api/v1/clothing?category=shirt&brand=FashionCo" \
  -H "Content-Type: application/json"
```

### Get Clothing Item

Retrieve a specific clothing item by ID.

**Endpoint**: `GET /api/v1/clothing/:id`

**Parameters**:
- `id`: Clothing item ID

**Response**: `200 OK`
```json
{
  "success": true,
  "data": {
    "id": "shirt-001",
    "name": "Classic Cotton T-Shirt",
    "brand": "FashionCo",
    "category": "shirt",
    "sizes": [
      {
        "size": "S",
        "measurements": {
          "chest": 86,
          "waist": 74,
          "length": 66
        },
        "fit": "regular"
      },
      {
        "size": "M",
        "measurements": {
          "chest": 91,
          "waist": 79,
          "length": 69
        },
        "fit": "regular"
      }
    ],
    "meshUrl": "/assets/meshes/tshirt.glb",
    "textureUrl": "/assets/textures/cotton-white.svg",
    "price": 29.99,
    "description": "Comfortable cotton t-shirt perfect for everyday wear"
  }
}
```

**Example**:
```bash
curl -X GET http://localhost:3002/api/v1/clothing/shirt-001 \
  -H "Content-Type: application/json"
```

## Fit Analysis

### Analyze Clothing Fit

Analyze how a clothing item fits the user's avatar using AI.

**Endpoint**: `POST /api/v1/fitting/analyze`  
**Authentication**: Required

**Request Body**:
```json
{
  "clothingItemId": "shirt-001"
}
```

**Response**: `200 OK`
```json
{
  "success": true,
  "data": {
    "clothingItemId": "shirt-001",
    "avatarId": "avatar_456",
    "recommendedSize": "M",
    "fitQuality": "good",
    "issues": [
      {
        "type": "length_issue",
        "severity": "minor",
        "bodyPart": "torso",
        "description": "Shirt may be slightly shorter than preferred"
      }
    ],
    "confidence": 0.85,
    "analysis": {
      "chestFit": "perfect",
      "waistFit": "good",
      "lengthFit": "slightly_short",
      "overallRating": 4.2
    },
    "alternatives": [
      {
        "size": "L",
        "reason": "Better length, looser fit",
        "confidence": 0.78
      }
    ]
  }
}
```

**Fit Quality Values**:
- `excellent`: Perfect fit (90-100% match)
- `good`: Good fit (70-89% match)
- `fair`: Acceptable fit (50-69% match)
- `poor`: Poor fit (<50% match)

**Issue Types**:
- `too_tight`: Garment too tight for body part
- `too_loose`: Garment too loose for body part
- `length_issue`: Length not optimal
- `width_issue`: Width not optimal

**Severity Levels**:
- `minor`: Cosmetic issue, still wearable
- `moderate`: Noticeable issue, may affect comfort
- `major`: Significant issue, not recommended

**Example**:
```bash
curl -X POST http://localhost:3002/api/v1/fitting/analyze \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "clothingItemId": "dress-001"
  }'
```

## Health Check

### System Health

Check API server health and status.

**Endpoint**: `GET /health`

**Response**: `200 OK`
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00Z",
  "version": "1.0.0",
  "database": "connected",
  "environment": "development",
  "services": {
    "database": "healthy",
    "redis": "healthy",
    "ai": "healthy"
  },
  "metrics": {
    "uptime": 3600,
    "memory": {
      "used": 125829120,
      "total": 268435456
    },
    "cpu": {
      "user": 1000000,
      "system": 500000
    }
  },
  "users": 1,
  "avatars": 1
}
```

**Example**:
```bash
curl -X GET http://localhost:3002/health
```

## SDK Examples

### JavaScript SDK

```javascript
import VirtualFittingRoom from '@vfr/sdk';

// Initialize client
const vfr = new VirtualFittingRoom({
  baseUrl: 'http://localhost:3002',
  apiKey: 'your-api-key'
});

// User authentication
const loginResult = await vfr.auth.login({
  email: 'test@example.com',
  password: 'password123'
});

// Create avatar
const avatar = await vfr.avatars.create({
  measurements: {
    height: 175,
    chest: 95,
    waist: 85,
    hips: 100
  }
});

// Analyze fit
const fitAnalysis = await vfr.fitting.analyze({
  clothingItemId: 'shirt-001'
});

console.log('Recommended size:', fitAnalysis.recommendedSize);
console.log('Fit quality:', fitAnalysis.fitQuality);
```

### Python SDK

```python
from vfr_sdk import VirtualFittingRoom

# Initialize client
vfr = VirtualFittingRoom(
    base_url='http://localhost:3002',
    api_key='your-api-key'
)

# User authentication
login_result = vfr.auth.login(
    email='test@example.com',
    password='password123'
)

# Create avatar
avatar = vfr.avatars.create({
    'measurements': {
        'height': 175,
        'chest': 95,
        'waist': 85,
        'hips': 100
    }
})

# Analyze fit
fit_analysis = vfr.fitting.analyze({
    'clothingItemId': 'shirt-001'
})

print(f"Recommended size: {fit_analysis['recommendedSize']}")
print(f"Fit quality: {fit_analysis['fitQuality']}")
```

## Webhook Integration

### Webhook Events

The API can send webhooks for important events:

**Supported Events**:
- `avatar.created`: New avatar created
- `avatar.updated`: Avatar measurements updated
- `fitting.analyzed`: Fit analysis completed
- `user.registered`: New user registration

**Webhook Payload**:
```json
{
  "event": "fitting.analyzed",
  "timestamp": "2024-01-15T10:30:00Z",
  "data": {
    "userId": "user_123",
    "clothingItemId": "shirt-001",
    "result": {
      "recommendedSize": "M",
      "fitQuality": "good",
      "confidence": 0.85
    }
  }
}
```

### Webhook Configuration

```bash
# Register webhook endpoint
curl -X POST http://localhost:3002/api/v1/webhooks \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://your-domain.com/webhooks/vfr",
    "events": ["fitting.analyzed", "avatar.created"],
    "secret": "your-webhook-secret"
  }'
```

## Testing

### Test Environment

**Base URL**: `http://localhost:3002` (Development)

**Test Credentials**:
```json
{
  "email": "test@example.com",
  "password": "password123"
}
```

**Test Data**:
- Pre-created clothing items available
- Sample avatar measurements provided
- Mock AI analysis for fast testing

### Postman Collection

Import the Postman collection for easy API testing:

```bash
# Download collection
curl -o vfr-api.postman_collection.json \
  https://api.virtual-fitting-room.com/docs/postman/collection.json

# Import into Postman
# File > Import > Select downloaded file
```

### Environment Variables

```json
{
  "baseUrl": "http://localhost:3002",
  "token": "{{jwt_token}}",
  "userId": "{{user_id}}",
  "avatarId": "{{avatar_id}}"
}
```

## Error Codes Reference

| Code | Description | HTTP Status |
|------|-------------|-------------|
| `VALIDATION_ERROR` | Request validation failed | 400 |
| `AUTHENTICATION_REQUIRED` | Missing or invalid token | 401 |
| `INSUFFICIENT_PERMISSIONS` | User lacks required permissions | 403 |
| `RESOURCE_NOT_FOUND` | Requested resource not found | 404 |
| `DUPLICATE_RESOURCE` | Resource already exists | 409 |
| `RATE_LIMIT_EXCEEDED` | Too many requests | 429 |
| `INTERNAL_ERROR` | Server error | 500 |
| `SERVICE_UNAVAILABLE` | External service unavailable | 503 |

## Best Practices

### Authentication
- Store JWT tokens securely (httpOnly cookies recommended)
- Implement token refresh logic
- Handle 401 errors gracefully
- Use HTTPS in production

### Rate Limiting
- Implement exponential backoff for retries
- Cache responses when appropriate
- Batch requests when possible
- Monitor rate limit headers

### Error Handling
```javascript
const handleApiError = (error) => {
  switch (error.status) {
    case 401:
      // Redirect to login
      redirectToLogin();
      break;
    case 429:
      // Wait and retry
      setTimeout(() => retryRequest(), 1000);
      break;
    case 500:
      // Show error message
      showErrorMessage('Server error, please try again');
      break;
    default:
      console.error('API Error:', error);
  }
};
```

### Performance
- Use pagination for large datasets
- Implement client-side caching
- Compress request/response data
- Use CDN for static assets

---

For more information, see the [Architecture Documentation](ARCHITECTURE.md) and [Development Guide](DEVELOPMENT.md).