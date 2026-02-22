# 🔍 Microservices Observability Platform

A comprehensive observability platform for microservices featuring centralized logging with Elasticsearch and Fluentd, metrics collection with Prometheus, and a real-time React dashboard.

## 📋 Table of Contents

- [Architecture](#architecture)
- [Features](#features)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Usage](#usage)
- [Service URLs](#service-urls)
- [Troubleshooting](#troubleshooting)
- [Architecture Diagram](#architecture-diagram)

## 🏗️ Architecture

This platform consists of:

- **3 Microservices** (Service A, B, C) - Express.js applications that generate logs and metrics
- **Fluentd** - Log aggregation and forwarding to Elasticsearch
- **Elasticsearch** - Centralized log storage and search
- **Prometheus** - Metrics collection and storage
- **Backend API** - Express.js API that aggregates data from Elasticsearch and Prometheus
- **Frontend Dashboard** - React application for visualizing logs and metrics

## ✨ Features

- **Real-time Logging**: All microservice logs are collected and viewable in real-time
- **Metrics Visualization**: Request counts displayed in interactive bar charts
- **Centralized Dashboard**: Single pane of glass for observability
- **Auto-refresh**: Dashboard updates every 5 seconds
- **Scalable Architecture**: Easy to add more services

## 📦 Prerequisites

Before you begin, ensure you have the following installed:

- **Docker** (version 20.10 or higher)
- **Docker Compose** (version 2.0 or higher)
- **Node.js** (version 18 or higher) - for local development only
- **Git** - for cloning the repository

### Verify Installation

```bash
docker --version
docker-compose --version
node --version
```

## 🚀 Installation

### Step 1: Clone or Navigate to Project Directory

```bash
cd observability-platform
```

### Step 2: Build and Start All Services

```bash
docker-compose up --build
```

This command will:
1. Build Docker images for all services
2. Start all containers in the correct order
3. Set up networking between services
4. Initialize Elasticsearch and Prometheus

**Note**: The initial build may take 5-10 minutes depending on your internet speed.

### Step 3: Wait for Services to Initialize

Wait for all services to be ready. You should see logs indicating:
- `Service A is running on port 3000`
- `Service B is running on port 3001`
- `Service C is running on port 3002`
- `Backend API is running on port 4000`
- Elasticsearch: `Node started`

## 📊 Usage

### Accessing the Dashboard

1. Open your web browser
2. Navigate to: **http://localhost:3030**
3. You should see the Observability Dashboard

### Generating Traffic

To see logs and metrics, generate some traffic to the services:

```bash
# Hit Service A
curl http://localhost:3000

# Hit Service B
curl http://localhost:3001

# Hit Service C
curl http://localhost:3002
```

Or use PowerShell on Windows:

```powershell
Invoke-WebRequest http://localhost:3000
Invoke-WebRequest http://localhost:3001
Invoke-WebRequest http://localhost:3002
```

### Viewing Metrics

Each service exposes Prometheus metrics at `/metrics`:

```bash
curl http://localhost:3000/metrics
curl http://localhost:3001/metrics
curl http://localhost:3002/metrics
```

### Generate Continuous Traffic (Optional)

**Linux/Mac:**
```bash
while true; do curl http://localhost:3000; curl http://localhost:3001; curl http://localhost:3002; sleep 2; done
```

**Windows PowerShell:**
```powershell
while ($true) { Invoke-WebRequest http://localhost:3000; Invoke-WebRequest http://localhost:3001; Invoke-WebRequest http://localhost:3002; Start-Sleep 2 }
```

## 🌐 Service URLs

| Service | URL | Description |
|---------|-----|-------------|
| **Dashboard** | http://localhost:3030 | Main observability dashboard |
| **Service A** | http://localhost:3000 | Microservice A |
| **Service B** | http://localhost:3001 | Microservice B |
| **Service C** | http://localhost:3002 | Microservice C |
| **Backend API** | http://localhost:4000 | Aggregation API |
| **Prometheus** | http://localhost:9090 | Prometheus UI |
| **Elasticsearch** | http://localhost:9200 | Elasticsearch API |

### API Endpoints

**Backend API:**
- `GET /` - Health check
- `GET /api/logs` - Fetch all logs from Elasticsearch
- `GET /api/metrics` - Fetch metrics from Prometheus

**Microservices:**
- `GET /` - Health check + request counter
- `GET /metrics` - Prometheus metrics

## 🛑 Stopping the Platform

To stop all services:

```bash
docker-compose down
```

To stop and remove all data (including logs and metrics):

```bash
docker-compose down -v
```

## 🐛 Troubleshooting

### Issue: "Cannot connect to Docker daemon"

**Solution:**
- Ensure Docker Desktop is running
- On Windows: Start Docker Desktop from Start Menu
- On Mac: Start Docker from Applications
- On Linux: `sudo systemctl start docker`

### Issue: "Port already in use"

**Solution:**
- Check if another application is using the ports
- Stop the conflicting application or change ports in `docker-compose.yml`

```bash
# Check what's using port 3000
netstat -ano | findstr :3000  # Windows
lsof -i :3000                  # Mac/Linux
```

### Issue: "Services not appearing in dashboard"

**Possible Causes:**
1. **Elasticsearch not ready**: Wait 2-3 minutes for Elasticsearch to fully initialize
2. **No traffic generated**: Send requests to the services (see "Generating Traffic" section)
3. **Browser cache**: Hard refresh the browser (Ctrl+F5 / Cmd+Shift+R)

**Solution:**
```bash
# Check if Elasticsearch is running
curl http://localhost:9200

# Check backend API
curl http://localhost:4000/api/logs
```

### Issue: "Frontend shows connection error"

**Solution:**
- Ensure all services are running: `docker-compose ps`
- Check backend logs: `docker logs backend`
- Verify backend is accessible: `curl http://localhost:4000`

### Issue: "Build fails with network error"

**Solution:**
- Check your internet connection
- Retry the build: `docker-compose build --no-cache`
- If behind a proxy, configure Docker to use it

### Issue: "Elasticsearch exits with code 78 or 137"

**Solution:**
- Increase Docker memory allocation to at least 4GB
- Docker Desktop → Settings → Resources → Memory → 4GB+

### Issue: "Logs not appearing in Elasticsearch"

**Solution:**
1. Check Fluentd logs: `docker logs fluentd`
2. Verify services are logging: `docker logs service-a`
3. Restart Fluentd: `docker-compose restart fluentd`

## 📈 Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend Dashboard                       │
│                    (React - Port 3030)                       │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                     Backend API                              │
│                  (Express - Port 4000)                       │
└───────┬─────────────────────────────────────────┬───────────┘
        │                                         │
        ▼                                         ▼
┌──────────────────┐                    ┌──────────────────┐
│  Elasticsearch   │                    │   Prometheus     │
│   (Port 9200)    │                    │   (Port 9090)    │
└────────▲─────────┘                    └────────▲─────────┘
         │                                       │
         │                                       │
    ┌────┴────┐                         ┌────────┴────────┐
    │         │                         │        │        │
    │         │                         │        │        │
┌───▼───┐ ┌──▼────┐ ┌───────┐     ┌───▼──┐ ┌──▼───┐ ┌──▼───┐
│Fluentd│ │Service│ │Service│     │Service│ │Service│ │Service│
│       │ │  A    │ │  B    │     │  A    │ │  B   │ │  C   │
│(24224)│ │(3000) │ │(3001) │     │(3000) │ │(3001)│ │(3002)│
└───▲───┘ └───┬───┘ └───┬───┘     └───────┘ └──────┘ └──────┘
    │         │         │
    └─────────┴─────────┘
       Logs via Fluentd Driver
```

## 🔄 Data Flow

1. **Logs**: Services → Fluentd → Elasticsearch → Backend API → Dashboard
2. **Metrics**: Services expose `/metrics` → Prometheus scrapes → Backend API → Dashboard

## 📝 Technology Stack

- **Frontend**: React 18, Recharts, Axios
- **Backend**: Node.js, Express, Axios, CORS
- **Microservices**: Node.js, Express
- **Log Aggregation**: Fluentd
- **Log Storage**: Elasticsearch 8.10
- **Metrics**: Prometheus
- **Containerization**: Docker, Docker Compose

## 🎯 Next Steps

- Add more microservices by copying the existing service structure
- Implement Grafana dashboards for advanced visualization
- Add alerting rules to Prometheus
- Implement distributed tracing with Jaeger
- Add authentication to the dashboard
- Set up log retention policies

## 📄 License

This project is open source and available under the MIT License.

## 🤝 Contributing

Contributions are welcome! Feel free to submit issues or pull requests.

---

**Happy Observing! 🔍📊**
