# Deployment Guide

## Overview

This guide covers deploying the Virtual Fitting Room platform across different environments, from local development to production-scale deployment with high availability, security, and performance optimization.

## Deployment Environments

### Environment Overview

| Environment | Purpose | Scale | Availability | Data |
|-------------|---------|-------|--------------|------|
| **Development** | Local development | Single instance | N/A | Test data |
| **Staging** | Testing & QA | Small scale | 99% | Anonymized production data |
| **Production** | Live system | Auto-scaling | 99.9% | Real user data |

## Local Development Deployment

### Prerequisites

**System Requirements**:
- Node.js 18+ LTS
- MongoDB 6.0+ (optional, uses in-memory fallback)
- 8GB RAM minimum
- 10GB free disk space

**Development Tools**:
- Git
- Docker & Docker Compose (recommended)
- Postman (for API testing)

### Quick Start

```bash
# Clone repository
git clone https://github.com/your-org/virtual-fitting-room.git
cd virtual-fitting-room

# Install dependencies for all services
npm run install:all

# Start all services in development mode
npm run dev:all
```

### Manual Setup

**1. API Server**:
```bash
cd api
npm install
cp .env.example .env
npm run dev
```

**2. Web Platform**:
```bash
cd web-platform
npm install
npm run dev
```

**3. iOS Scanner** (optional):
```bash
cd ios-scanner
# Open VirtualFittingRoom.xcodeproj in Xcode
# Run on physical device with LiDAR
```

### Environment Configuration

**API Server (.env)**:
```env
# Server Configuration
NODE_ENV=development
PORT=3002
HOST=localhost

# Database (optional, uses in-memory fallback)
MONGODB_URI=mongodb://localhost:27017/virtual-fitting-room
REDIS_URL=redis://localhost:6379

# Security
JWT_SECRET=your-development-secret-key-change-in-production
BCRYPT_ROUNDS=10

# External Services (optional)
SENDGRID_API_KEY=your-sendgrid-key
AWS_ACCESS_KEY_ID=your-aws-key
AWS_SECRET_ACCESS_KEY=your-aws-secret

# Feature Flags
ENABLE_RATE_LIMITING=false
ENABLE_ANALYTICS=false
ENABLE_EMAIL_VERIFICATION=false
```

**Web Platform (.env)**:
```env
# API Configuration
VITE_API_URL=http://localhost:3002
VITE_ENABLE_DEV_TOOLS=true

# 3D Engine
VITE_ENABLE_PHYSICS=true
VITE_DEBUG_MODE=true
VITE_LOD_ENABLED=false

# Analytics (optional)
VITE_GOOGLE_ANALYTICS_ID=your-ga-id
VITE_MIXPANEL_TOKEN=your-mixpanel-token
```

## Docker Deployment

### Docker Compose Setup

**docker-compose.yml**:
```yaml
version: '3.8'

services:
  # API Server
  api:
    build:
      context: ./api
      dockerfile: Dockerfile
    ports:
      - "3002:3002"
    environment:
      - NODE_ENV=production
      - MONGODB_URI=mongodb://mongodb:27017/vfr
      - REDIS_URL=redis://redis:6379
      - JWT_SECRET=${JWT_SECRET}
    depends_on:
      - mongodb
      - redis
    volumes:
      - ./uploads:/app/uploads
    restart: unless-stopped

  # Web Platform
  web:
    build:
      context: ./web-platform
      dockerfile: Dockerfile
    ports:
      - "3000:80"
    environment:
      - VITE_API_URL=http://localhost:3002
    restart: unless-stopped

  # MongoDB Database
  mongodb:
    image: mongo:6.0
    ports:
      - "27017:27017"
    environment:
      - MONGO_INITDB_ROOT_USERNAME=admin
      - MONGO_INITDB_ROOT_PASSWORD=${MONGO_PASSWORD}
      - MONGO_INITDB_DATABASE=vfr
    volumes:
      - mongodb_data:/data/db
      - ./mongo-init.js:/docker-entrypoint-initdb.d/mongo-init.js
    restart: unless-stopped

  # Redis Cache
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    command: redis-server --requirepass ${REDIS_PASSWORD}
    volumes:
      - redis_data:/data
    restart: unless-stopped

  # Nginx Reverse Proxy
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - api
      - web
    restart: unless-stopped

volumes:
  mongodb_data:
  redis_data:
```

### Dockerfiles

**API Dockerfile** (`api/Dockerfile`):
```dockerfile
# Multi-stage build for production optimization
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force

# Copy source code
COPY . .

# Production image
FROM node:18-alpine AS runtime

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodeuser -u 1001

WORKDIR /app

# Copy built application
COPY --from=builder --chown=nodeuser:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nodeuser:nodejs /app .

# Set permissions
RUN chown -R nodeuser:nodejs /app
USER nodeuser

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3002/health || exit 1

EXPOSE 3002

CMD ["npm", "start"]
```

**Web Platform Dockerfile** (`web-platform/Dockerfile`):
```dockerfile
# Build stage
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm ci

# Copy source and build
COPY . .
RUN npm run build

# Production stage
FROM nginx:alpine

# Copy built assets
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy nginx configuration
COPY nginx.conf /etc/nginx/nginx.conf

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost/ || exit 1

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

### Deployment Commands

```bash
# Build and start all services
docker-compose up --build -d

# View logs
docker-compose logs -f

# Scale API servers
docker-compose up --scale api=3

# Update single service
docker-compose up -d --no-deps api

# Stop all services
docker-compose down

# Clean up (removes volumes)
docker-compose down -v
```

## Cloud Deployment

### AWS Deployment

#### Infrastructure Setup

**ECS Cluster with Fargate**:
```yaml
# ecs-cluster.yml
AWSTemplateFormatVersion: '2010-09-09'
Description: 'Virtual Fitting Room ECS Cluster'

Resources:
  VFRCluster:
    Type: AWS::ECS::Cluster
    Properties:
      ClusterName: vfr-production
      CapacityProviders:
        - FARGATE
        - FARGATE_SPOT
      DefaultCapacityProviderStrategy:
        - CapacityProvider: FARGATE
          Weight: 1
        - CapacityProvider: FARGATE_SPOT
          Weight: 3

  VFRTaskDefinition:
    Type: AWS::ECS::TaskDefinition
    Properties:
      Family: vfr-api
      NetworkMode: awsvpc
      RequiresCompatibilities:
        - FARGATE
      Cpu: 1024
      Memory: 2048
      ExecutionRoleArn: !Ref ECSExecutionRole
      TaskRoleArn: !Ref ECSTaskRole
      ContainerDefinitions:
        - Name: vfr-api
          Image: !Sub '${AWS::AccountId}.dkr.ecr.${AWS::Region}.amazonaws.com/vfr-api:latest'
          PortMappings:
            - ContainerPort: 3002
          Environment:
            - Name: NODE_ENV
              Value: production
            - Name: MONGODB_URI
              Value: !Sub 'mongodb://${DocumentDBCluster.Endpoint}:27017/vfr'
          LogConfiguration:
            LogDriver: awslogs
            Options:
              awslogs-group: !Ref CloudWatchLogGroup
              awslogs-region: !Ref AWS::Region
              awslogs-stream-prefix: ecs

  VFRService:
    Type: AWS::ECS::Service
    Properties:
      Cluster: !Ref VFRCluster
      TaskDefinition: !Ref VFRTaskDefinition
      DesiredCount: 3
      LaunchType: FARGATE
      NetworkConfiguration:
        AwsvpcConfiguration:
          SecurityGroups:
            - !Ref SecurityGroup
          Subnets:
            - !Ref PrivateSubnet1
            - !Ref PrivateSubnet2
      LoadBalancers:
        - ContainerName: vfr-api
          ContainerPort: 3002
          TargetGroupArn: !Ref TargetGroup
```

**RDS/DocumentDB Setup**:
```yaml
  DocumentDBCluster:
    Type: AWS::DocDB::DBCluster
    Properties:
      DBClusterIdentifier: vfr-docdb-cluster
      MasterUsername: admin
      MasterUserPassword: !Ref DBPassword
      BackupRetentionPeriod: 7
      PreferredBackupWindow: "03:00-04:00"
      PreferredMaintenanceWindow: "sun:04:00-sun:05:00"
      DBSubnetGroupName: !Ref DocumentDBSubnetGroup
      VpcSecurityGroupIds:
        - !Ref DocumentDBSecurityGroup

  DocumentDBInstance:
    Type: AWS::DocDB::DBInstance
    Properties:
      DBClusterIdentifier: !Ref DocumentDBCluster
      DBInstanceClass: db.t3.medium
      DBInstanceIdentifier: vfr-docdb-instance
```

#### Application Load Balancer

```yaml
  ApplicationLoadBalancer:
    Type: AWS::ElasticLoadBalancingV2::LoadBalancer
    Properties:
      Name: vfr-alb
      Type: application
      Scheme: internet-facing
      SecurityGroups:
        - !Ref ALBSecurityGroup
      Subnets:
        - !Ref PublicSubnet1
        - !Ref PublicSubnet2

  TargetGroup:
    Type: AWS::ElasticLoadBalancingV2::TargetGroup
    Properties:
      Name: vfr-targets
      Port: 3002
      Protocol: HTTP
      TargetType: ip
      VpcId: !Ref VPC
      HealthCheckPath: /health
      HealthCheckIntervalSeconds: 30
      HealthyThresholdCount: 2
      UnhealthyThresholdCount: 3

  Listener:
    Type: AWS::ElasticLoadBalancingV2::Listener
    Properties:
      DefaultActions:
        - Type: forward
          TargetGroupArn: !Ref TargetGroup
      LoadBalancerArn: !Ref ApplicationLoadBalancer
      Port: 443
      Protocol: HTTPS
      Certificates:
        - CertificateArn: !Ref SSLCertificate
```

#### Auto Scaling

```yaml
  ScalableTarget:
    Type: AWS::ApplicationAutoScaling::ScalableTarget
    Properties:
      MaxCapacity: 10
      MinCapacity: 3
      ResourceId: !Sub 'service/${VFRCluster}/${VFRService.Name}'
      RoleARN: !Sub 'arn:aws:iam::${AWS::AccountId}:role/aws-service-role/ecs.application-autoscaling.amazonaws.com/AWSServiceRoleForApplicationAutoScaling_ECSService'
      ScalableDimension: ecs:service:DesiredCount
      ServiceNamespace: ecs

  ScalingPolicy:
    Type: AWS::ApplicationAutoScaling::ScalingPolicy
    Properties:
      PolicyName: vfr-scaling-policy
      PolicyType: TargetTrackingScaling
      ScalingTargetId: !Ref ScalableTarget
      TargetTrackingScalingPolicyConfiguration:
        PredefinedMetricSpecification:
          PredefinedMetricType: ECSServiceAverageCPUUtilization
        TargetValue: 70.0
        ScaleOutCooldown: 300
        ScaleInCooldown: 300
```

### Kubernetes Deployment

#### Namespace and ConfigMap

```yaml
# k8s/namespace.yml
apiVersion: v1
kind: Namespace
metadata:
  name: vfr-production

---
# k8s/configmap.yml
apiVersion: v1
kind: ConfigMap
metadata:
  name: vfr-config
  namespace: vfr-production
data:
  NODE_ENV: "production"
  MONGODB_URI: "mongodb://mongodb-service:27017/vfr"
  REDIS_URL: "redis://redis-service:6379"
```

#### Secrets

```yaml
# k8s/secrets.yml
apiVersion: v1
kind: Secret
metadata:
  name: vfr-secrets
  namespace: vfr-production
type: Opaque
data:
  JWT_SECRET: <base64-encoded-secret>
  MONGODB_PASSWORD: <base64-encoded-password>
  REDIS_PASSWORD: <base64-encoded-password>
```

#### API Deployment

```yaml
# k8s/api-deployment.yml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: vfr-api
  namespace: vfr-production
spec:
  replicas: 3
  selector:
    matchLabels:
      app: vfr-api
  template:
    metadata:
      labels:
        app: vfr-api
    spec:
      containers:
      - name: api
        image: vfr/api:latest
        ports:
        - containerPort: 3002
        env:
        - name: NODE_ENV
          valueFrom:
            configMapKeyRef:
              name: vfr-config
              key: NODE_ENV
        - name: JWT_SECRET
          valueFrom:
            secretKeyRef:
              name: vfr-secrets
              key: JWT_SECRET
        resources:
          requests:
            memory: "512Mi"
            cpu: "250m"
          limits:
            memory: "1Gi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /health
            port: 3002
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /health
            port: 3002
          initialDelaySeconds: 5
          periodSeconds: 5

---
apiVersion: v1
kind: Service
metadata:
  name: vfr-api-service
  namespace: vfr-production
spec:
  selector:
    app: vfr-api
  ports:
  - port: 3002
    targetPort: 3002
  type: ClusterIP
```

#### Web Platform Deployment

```yaml
# k8s/web-deployment.yml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: vfr-web
  namespace: vfr-production
spec:
  replicas: 2
  selector:
    matchLabels:
      app: vfr-web
  template:
    metadata:
      labels:
        app: vfr-web
    spec:
      containers:
      - name: web
        image: vfr/web:latest
        ports:
        - containerPort: 80
        resources:
          requests:
            memory: "256Mi"
            cpu: "100m"
          limits:
            memory: "512Mi"
            cpu: "200m"

---
apiVersion: v1
kind: Service
metadata:
  name: vfr-web-service
  namespace: vfr-production
spec:
  selector:
    app: vfr-web
  ports:
  - port: 80
    targetPort: 80
  type: ClusterIP
```

#### Ingress Configuration

```yaml
# k8s/ingress.yml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: vfr-ingress
  namespace: vfr-production
  annotations:
    nginx.ingress.kubernetes.io/rewrite-target: /
    nginx.ingress.kubernetes.io/ssl-redirect: "true"
    cert-manager.io/cluster-issuer: "letsencrypt-prod"
spec:
  tls:
  - hosts:
    - api.virtual-fitting-room.com
    - app.virtual-fitting-room.com
    secretName: vfr-tls
  rules:
  - host: api.virtual-fitting-room.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: vfr-api-service
            port:
              number: 3002
  - host: app.virtual-fitting-room.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: vfr-web-service
            port:
              number: 80
```

#### Horizontal Pod Autoscaler

```yaml
# k8s/hpa.yml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: vfr-api-hpa
  namespace: vfr-production
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: vfr-api
  minReplicas: 3
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
```

### Deployment Commands

```bash
# Apply all Kubernetes configurations
kubectl apply -f k8s/

# Check deployment status
kubectl get pods -n vfr-production

# View logs
kubectl logs -f deployment/vfr-api -n vfr-production

# Scale manually
kubectl scale deployment vfr-api --replicas=5 -n vfr-production

# Update deployment
kubectl set image deployment/vfr-api api=vfr/api:v2.0.0 -n vfr-production

# Rollback deployment
kubectl rollout undo deployment/vfr-api -n vfr-production
```

## Database Setup

### MongoDB Production Configuration

**Replica Set Setup**:
```javascript
// mongo-init.js
rs.initiate({
  _id: "vfr-replica-set",
  members: [
    { _id: 0, host: "mongodb-primary:27017", priority: 1 },
    { _id: 1, host: "mongodb-secondary-1:27017", priority: 0.5 },
    { _id: 2, host: "mongodb-secondary-2:27017", priority: 0.5 }
  ]
});

// Create application database and user
use vfr;

db.createUser({
  user: "vfr-app",
  pwd: passwordPrompt(),
  roles: [
    { role: "readWrite", db: "vfr" },
    { role: "dbAdmin", db: "vfr" }
  ]
});

// Create indexes for performance
db.users.createIndex({ email: 1 }, { unique: true });
db.avatars.createIndex({ userId: 1, isActive: 1 });
db.measurements.createIndex({ userId: 1, timestamp: -1 });
db.fittingResults.createIndex({ userId: 1, clothingItemId: 1, timestamp: -1 });
```

**MongoDB Configuration** (`mongod.conf`):
```yaml
# Network interfaces
net:
  port: 27017
  bindIp: 0.0.0.0

# Security
security:
  authorization: enabled

# Replication
replication:
  replSetName: vfr-replica-set

# Storage
storage:
  dbPath: /data/db
  journal:
    enabled: true
  wiredTiger:
    engineConfig:
      cacheSizeGB: 2

# Operations
operationProfiling:
  mode: slowOp
  slowOpThresholdMs: 100

# Logging
systemLog:
  destination: file
  path: /var/log/mongodb/mongod.log
  logAppend: true
```

### Redis Configuration

**Redis Configuration** (`redis.conf`):
```conf
# Network
bind 0.0.0.0
port 6379
protected-mode yes
requirepass your-redis-password

# Memory
maxmemory 1gb
maxmemory-policy allkeys-lru

# Persistence
save 900 1
save 300 10
save 60 10000

# Security
rename-command FLUSHDB ""
rename-command FLUSHALL ""
rename-command CONFIG ""

# Logging
loglevel notice
logfile /var/log/redis/redis-server.log
```

## SSL/TLS Configuration

### Nginx SSL Configuration

```nginx
# nginx.conf
events {
    worker_connections 1024;
}

http {
    upstream api_backend {
        server api:3002;
        keepalive 32;
    }

    upstream web_backend {
        server web:80;
        keepalive 32;
    }

    # Redirect HTTP to HTTPS
    server {
        listen 80;
        server_name _;
        return 301 https://$host$request_uri;
    }

    # API Server
    server {
        listen 443 ssl http2;
        server_name api.virtual-fitting-room.com;

        ssl_certificate /etc/nginx/ssl/cert.pem;
        ssl_certificate_key /etc/nginx/ssl/key.pem;
        
        # SSL Security
        ssl_protocols TLSv1.2 TLSv1.3;
        ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384;
        ssl_prefer_server_ciphers off;
        ssl_session_cache shared:SSL:10m;
        ssl_session_timeout 10m;

        # Security Headers
        add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
        add_header X-Frame-Options DENY always;
        add_header X-Content-Type-Options nosniff always;
        add_header X-XSS-Protection "1; mode=block" always;

        # API Proxy
        location / {
            proxy_pass http://api_backend;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            proxy_cache_bypass $http_upgrade;
            
            # Timeouts
            proxy_connect_timeout 30s;
            proxy_send_timeout 30s;
            proxy_read_timeout 30s;
        }

        # Health check endpoint
        location /health {
            access_log off;
            proxy_pass http://api_backend/health;
        }
    }

    # Web Application
    server {
        listen 443 ssl http2;
        server_name app.virtual-fitting-room.com;

        ssl_certificate /etc/nginx/ssl/cert.pem;
        ssl_certificate_key /etc/nginx/ssl/key.pem;

        # Static file caching
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
            proxy_pass http://web_backend;
        }

        # Main application
        location / {
            proxy_pass http://web_backend;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }
    }
}
```

### SSL Certificate Setup

**Let's Encrypt with Certbot**:
```bash
# Install certbot
apt-get update
apt-get install certbot python3-certbot-nginx

# Generate certificates
certbot certonly --standalone \
  -d api.virtual-fitting-room.com \
  -d app.virtual-fitting-room.com \
  --email admin@virtual-fitting-room.com \
  --agree-tos

# Auto-renewal
echo "0 12 * * * /usr/bin/certbot renew --quiet" | crontab -
```

## Monitoring & Logging

### Application Monitoring

**Prometheus Configuration** (`prometheus.yml`):
```yaml
global:
  scrape_interval: 15s

rule_files:
  - "alert_rules.yml"

scrape_configs:
  - job_name: 'vfr-api'
    static_configs:
      - targets: ['api:3002']
    metrics_path: '/metrics'
    scrape_interval: 30s

  - job_name: 'mongodb'
    static_configs:
      - targets: ['mongodb-exporter:9216']

  - job_name: 'redis'
    static_configs:
      - targets: ['redis-exporter:9121']

  - job_name: 'node-exporter'
    static_configs:
      - targets: ['node-exporter:9100']

alerting:
  alertmanagers:
    - static_configs:
        - targets: ['alertmanager:9093']
```

**Grafana Dashboards**:
```json
{
  "dashboard": {
    "title": "Virtual Fitting Room Metrics",
    "panels": [
      {
        "title": "API Response Time",
        "type": "graph",
        "targets": [
          {
            "expr": "histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))",
            "legendFormat": "95th percentile"
          }
        ]
      },
      {
        "title": "Active Users",
        "type": "stat",
        "targets": [
          {
            "expr": "vfr_active_users_total",
            "legendFormat": "Active Users"
          }
        ]
      },
      {
        "title": "Scan Success Rate",
        "type": "gauge",
        "targets": [
          {
            "expr": "rate(vfr_scans_successful_total[5m]) / rate(vfr_scans_total[5m]) * 100",
            "legendFormat": "Success Rate %"
          }
        ]
      }
    ]
  }
}
```

### Centralized Logging

**ELK Stack Configuration**:
```yaml
# docker-compose.logging.yml
version: '3.8'

services:
  elasticsearch:
    image: docker.elastic.co/elasticsearch/elasticsearch:8.8.0
    environment:
      - discovery.type=single-node
      - xpack.security.enabled=false
    volumes:
      - elasticsearch_data:/usr/share/elasticsearch/data
    ports:
      - "9200:9200"

  logstash:
    image: docker.elastic.co/logstash/logstash:8.8.0
    volumes:
      - ./logstash.conf:/usr/share/logstash/pipeline/logstash.conf
    ports:
      - "5044:5044"
    depends_on:
      - elasticsearch

  kibana:
    image: docker.elastic.co/kibana/kibana:8.8.0
    environment:
      - ELASTICSEARCH_HOSTS=http://elasticsearch:9200
    ports:
      - "5601:5601"
    depends_on:
      - elasticsearch

volumes:
  elasticsearch_data:
```

**Logstash Configuration** (`logstash.conf`):
```conf
input {
  beats {
    port => 5044
  }
}

filter {
  if [fields][service] == "vfr-api" {
    json {
      source => "message"
    }
    
    date {
      match => [ "timestamp", "ISO8601" ]
    }
    
    mutate {
      add_field => { "service" => "api" }
    }
  }
}

output {
  elasticsearch {
    hosts => ["elasticsearch:9200"]
    index => "vfr-logs-%{+YYYY.MM.dd}"
  }
}
```

## CI/CD Pipeline

### GitHub Actions Workflow

```yaml
# .github/workflows/deploy.yml
name: Deploy Virtual Fitting Room

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

env:
  REGISTRY: ghcr.io
  IMAGE_NAME_API: ${{ github.repository }}/api
  IMAGE_NAME_WEB: ${{ github.repository }}/web

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '18'
        cache: 'npm'
        cache-dependency-path: |
          api/package-lock.json
          web-platform/package-lock.json
    
    - name: Install API dependencies
      run: |
        cd api
        npm ci
    
    - name: Install Web dependencies
      run: |
        cd web-platform
        npm ci
    
    - name: Run API tests
      run: |
        cd api
        npm test
    
    - name: Run Web tests
      run: |
        cd web-platform
        npm test
    
    - name: Type check
      run: |
        cd api && npm run type-check
        cd ../web-platform && npm run type-check
    
    - name: Lint
      run: |
        cd api && npm run lint
        cd ../web-platform && npm run lint

  build:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Log in to Container Registry
      uses: docker/login-action@v2
      with:
        registry: ${{ env.REGISTRY }}
        username: ${{ github.actor }}
        password: ${{ secrets.GITHUB_TOKEN }}
    
    - name: Build and push API image
      uses: docker/build-push-action@v4
      with:
        context: ./api
        push: true
        tags: |
          ${{ env.REGISTRY }}/${{ env.IMAGE_NAME_API }}:latest
          ${{ env.REGISTRY }}/${{ env.IMAGE_NAME_API }}:${{ github.sha }}
    
    - name: Build and push Web image
      uses: docker/build-push-action@v4
      with:
        context: ./web-platform
        push: true
        tags: |
          ${{ env.REGISTRY }}/${{ env.IMAGE_NAME_WEB }}:latest
          ${{ env.REGISTRY }}/${{ env.IMAGE_NAME_WEB }}:${{ github.sha }}

  deploy:
    needs: build
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Configure AWS credentials
      uses: aws-actions/configure-aws-credentials@v2
      with:
        aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
        aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
        aws-region: us-east-1
    
    - name: Update ECS service
      run: |
        aws ecs update-service \
          --cluster vfr-production \
          --service vfr-api-service \
          --force-new-deployment
    
    - name: Wait for deployment
      run: |
        aws ecs wait services-stable \
          --cluster vfr-production \
          --services vfr-api-service
    
    - name: Notify Slack
      uses: 8398a7/action-slack@v3
      with:
        status: ${{ job.status }}
        text: 'Virtual Fitting Room deployed successfully!'
      env:
        SLACK_WEBHOOK_URL: ${{ secrets.SLACK_WEBHOOK }}
```

## Security Configuration

### Environment Variables Security

**AWS Secrets Manager Integration**:
```javascript
// secrets-manager.js
const AWS = require('aws-sdk');
const secretsManager = new AWS.SecretsManager({ region: 'us-east-1' });

async function getSecrets() {
  const secretName = 'vfr/production/secrets';
  
  try {
    const result = await secretsManager.getSecretValue({ SecretId: secretName }).promise();
    const secrets = JSON.parse(result.SecretString);
    
    return {
      JWT_SECRET: secrets.JWT_SECRET,
      MONGODB_URI: secrets.MONGODB_URI,
      REDIS_URL: secrets.REDIS_URL,
      // ... other secrets
    };
  } catch (error) {
    console.error('Error retrieving secrets:', error);
    throw error;
  }
}

module.exports = { getSecrets };
```

### Security Headers

```javascript
// security-middleware.js
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const securityMiddleware = (app) => {
  // Security headers
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "https:"],
        scriptSrc: ["'self'"],
        connectSrc: ["'self'", "https://api.virtual-fitting-room.com"]
      }
    },
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true
    }
  }));

  // Rate limiting
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP'
  });
  
  app.use('/api/', limiter);
  
  // API key rate limiting for premium users
  const apiKeyLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 1000,
    keyGenerator: (req) => req.headers['x-api-key'],
    skip: (req) => !req.headers['x-api-key']
  });
  
  app.use('/api/', apiKeyLimiter);
};

module.exports = securityMiddleware;
```

## Performance Optimization

### CDN Configuration

**CloudFront Distribution**:
```yaml
# cloudfront-distribution.yml
AWSTemplateFormatVersion: '2010-09-09'

Resources:
  CloudFrontDistribution:
    Type: AWS::CloudFront::Distribution
    Properties:
      DistributionConfig:
        Origins:
          - Id: WebOrigin
            DomainName: !GetAtt ApplicationLoadBalancer.DNSName
            CustomOriginConfig:
              HTTPPort: 443
              OriginProtocolPolicy: https-only
        DefaultCacheBehavior:
          TargetOriginId: WebOrigin
          ViewerProtocolPolicy: redirect-to-https
          CachePolicyId: 4135ea2d-6df8-44a3-9df3-4b5a84be39ad # Managed-CachingOptimized
          ResponseHeadersPolicyId: 67f7725c-6f97-4210-82d7-5512b31e9d03 # Managed-SecurityHeadersPolicy
        CacheBehaviors:
          - PathPattern: "/assets/*"
            TargetOriginId: WebOrigin
            ViewerProtocolPolicy: redirect-to-https
            CachePolicyId: 658327ea-f89d-4fab-a63d-7e88639e58f6 # Managed-CachingOptimizedForUncompressedObjects
            TTL: 31536000 # 1 year
        Enabled: true
        DefaultRootObject: index.html
        Aliases:
          - app.virtual-fitting-room.com
        ViewerCertificate:
          AcmCertificateArn: !Ref SSLCertificate
          SslSupportMethod: sni-only
```

### Database Optimization

**MongoDB Performance Tuning**:
```javascript
// db-optimization.js
const optimizeQueries = async (db) => {
  // Create compound indexes
  await db.collection('avatars').createIndex(
    { userId: 1, isActive: 1, createdAt: -1 },
    { background: true }
  );
  
  await db.collection('fittingResults').createIndex(
    { userId: 1, clothingItemId: 1, timestamp: -1 },
    { background: true }
  );
  
  // TTL index for temporary data
  await db.collection('scanSessions').createIndex(
    { createdAt: 1 },
    { expireAfterSeconds: 3600, background: true } // 1 hour TTL
  );
  
  // Text search index
  await db.collection('clothing').createIndex(
    { name: "text", brand: "text", description: "text" },
    { background: true }
  );
};

// Query optimization
const findUserAvatars = async (userId, options = {}) => {
  const pipeline = [
    { $match: { userId: new ObjectId(userId) } },
    { $sort: { createdAt: -1 } },
    { $limit: options.limit || 10 },
    {
      $project: {
        measurements: 1,
        isActive: 1,
        createdAt: 1,
        'measurements.scanId': 0 // Exclude sensitive data
      }
    }
  ];
  
  return await db.collection('avatars').aggregate(pipeline).toArray();
};
```

## Backup & Disaster Recovery

### Automated Backups

**MongoDB Backup Script**:
```bash
#!/bin/bash
# backup-mongodb.sh

BACKUP_DIR="/backups/mongodb"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_NAME="vfr_backup_$DATE"

# Create backup directory
mkdir -p $BACKUP_DIR

# MongoDB dump
mongodump --host mongodb-replica-set/mongodb-primary:27017,mongodb-secondary-1:27017,mongodb-secondary-2:27017 \
         --db vfr \
         --username $MONGO_USERNAME \
         --password $MONGO_PASSWORD \
         --authenticationDatabase admin \
         --out $BACKUP_DIR/$BACKUP_NAME

# Compress backup
tar -czf $BACKUP_DIR/$BACKUP_NAME.tar.gz -C $BACKUP_DIR $BACKUP_NAME
rm -rf $BACKUP_DIR/$BACKUP_NAME

# Upload to S3
aws s3 cp $BACKUP_DIR/$BACKUP_NAME.tar.gz s3://vfr-backups/mongodb/

# Cleanup local backups older than 7 days
find $BACKUP_DIR -type f -mtime +7 -delete

echo "Backup completed: $BACKUP_NAME.tar.gz"
```

**Automated Backup with Cron**:
```bash
# Add to crontab
0 2 * * * /opt/scripts/backup-mongodb.sh >> /var/log/backup.log 2>&1
0 6 * * 0 /opt/scripts/backup-full-system.sh >> /var/log/backup.log 2>&1
```

### Disaster Recovery Plan

**Recovery Procedures**:
```bash
#!/bin/bash
# disaster-recovery.sh

# 1. Restore from latest backup
LATEST_BACKUP=$(aws s3 ls s3://vfr-backups/mongodb/ | sort | tail -n 1 | awk '{print $4}')
aws s3 cp s3://vfr-backups/mongodb/$LATEST_BACKUP /tmp/

# 2. Extract and restore
cd /tmp
tar -xzf $LATEST_BACKUP
mongorestore --host mongodb-primary:27017 --db vfr /tmp/vfr_backup_*/vfr/

# 3. Verify data integrity
mongo --host mongodb-primary:27017 vfr --eval "
  print('Users count:', db.users.count());
  print('Avatars count:', db.avatars.count());
  print('Latest user:', JSON.stringify(db.users.findOne({}, {}, {created: -1})));
"

# 4. Restart services
kubectl rollout restart deployment/vfr-api -n vfr-production
kubectl rollout restart deployment/vfr-web -n vfr-production

echo "Disaster recovery completed"
```

## Troubleshooting

### Common Issues

**1. High Memory Usage**:
```bash
# Check memory usage
kubectl top pods -n vfr-production

# Increase memory limits
kubectl patch deployment vfr-api -n vfr-production -p='{"spec":{"template":{"spec":{"containers":[{"name":"api","resources":{"limits":{"memory":"2Gi"}}}]}}}}'
```

**2. Database Connection Issues**:
```javascript
// Connection health check
const checkDatabaseHealth = async () => {
  try {
    await mongoose.connection.db.admin().ping();
    console.log('Database connection: healthy');
  } catch (error) {
    console.error('Database connection: unhealthy', error);
    // Trigger alert
    await notifyHealthCheck('database', 'unhealthy', error.message);
  }
};
```

**3. SSL Certificate Renewal**:
```bash
# Check certificate expiration
echo | openssl s_client -servername api.virtual-fitting-room.com -connect api.virtual-fitting-room.com:443 2>/dev/null | openssl x509 -noout -dates

# Renew certificates
certbot renew --dry-run
```

---

This deployment guide provides comprehensive instructions for deploying the Virtual Fitting Room platform across different environments and scales. For additional support, see the [Development Guide](DEVELOPMENT.md) and [Architecture Documentation](ARCHITECTURE.md).