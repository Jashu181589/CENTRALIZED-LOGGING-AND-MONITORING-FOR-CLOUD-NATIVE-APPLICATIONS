const express = require('express');
const app = express();
const port = 3002;

// Metrics storage
let requestCount = 0;
let errorCount = 0;
let activeConnections = 0;
const requestDurations = [];
const histogramBuckets = [0.1, 0.5, 1, 2, 5];

let lastCpuUsage = process.cpuUsage();
let lastMeasureTime = Date.now();

app.use((req, res, next) => {
  if (req.path === '/metrics') return next();
  
  activeConnections++;
  const startTime = Date.now();
  
  res.on('finish', () => {
    activeConnections--;
    const duration = (Date.now() - startTime) / 1000;
    requestDurations.push(duration);
    requestCount++;
    
    console.log(`[INFO] Service C: Request received at ${new Date().toISOString()} - Duration: ${duration.toFixed(3)}s`);
  });
  
  next();
});

app.get('/', (req, res) => {
  if (Math.random() < 0.1) {
    errorCount++;
    console.error(`[ERROR] Service C: Simulated error at ${new Date().toISOString()}`);
    return res.status(500).json({ 
      service: 'Service C', 
      status: 'error',
      message: 'Simulated random error for testing'
    });
  }
  
  const delay = Math.floor(Math.random() * 450) + 50;
  setTimeout(() => {
    res.json({ 
      service: 'Service C', 
      status: 'running', 
      requests: requestCount,
      errors: errorCount,
      activeConnections: activeConnections
    });
  }, delay);
});

app.get('/health', (req, res) => {
  res.json({ status: 'healthy' });
});

function getCpuUsage() {
  const now = Date.now();
  const currentCpuUsage = process.cpuUsage();
  
  const userDiff = currentCpuUsage.user - lastCpuUsage.user;
  const systemDiff = currentCpuUsage.system - lastCpuUsage.system;
  const timeDiff = (now - lastMeasureTime) * 1000;
  
  const cpuPercent = ((userDiff + systemDiff) / timeDiff) * 100;
  
  lastCpuUsage = currentCpuUsage;
  lastMeasureTime = now;
  
  return Math.min(Math.max(cpuPercent, 0), 100);
}

function calculateHistogram() {
  const buckets = histogramBuckets.map(bucket => {
    const count = requestDurations.filter(d => d <= bucket).length;
    return { le: bucket, count };
  });
  
  buckets.push({ le: '+Inf', count: requestDurations.length });
  return buckets;
}

app.get('/metrics', (req, res) => {
  const memUsage = process.memoryUsage();
  const cpuUsage = getCpuUsage();
  const histogram = calculateHistogram();
  const totalDuration = requestDurations.reduce((sum, d) => sum + d, 0);
  
  let metrics = `# HELP http_requests_total Total HTTP requests
# TYPE http_requests_total counter
http_requests_total{service="service-c"} ${requestCount}

# HELP http_requests_errors_total Total HTTP request errors
# TYPE http_requests_errors_total counter
http_requests_errors_total{service="service-c"} ${errorCount}

# HELP active_connections Current active connections
# TYPE active_connections gauge
active_connections{service="service-c"} ${activeConnections}

# HELP http_request_duration_seconds HTTP request duration in seconds
# TYPE http_request_duration_seconds histogram
`;

  histogram.forEach(bucket => {
    metrics += `http_request_duration_seconds_bucket{service="service-c",le="${bucket.le}"} ${bucket.count}\n`;
  });
  
  metrics += `http_request_duration_seconds_sum{service="service-c"} ${totalDuration.toFixed(3)}
http_request_duration_seconds_count{service="service-c"} ${requestDurations.length}

# HELP process_memory_usage_bytes Process memory usage in bytes
# TYPE process_memory_usage_bytes gauge
process_memory_usage_bytes{service="service-c",type="rss"} ${memUsage.rss}
process_memory_usage_bytes{service="service-c",type="heapTotal"} ${memUsage.heapTotal}
process_memory_usage_bytes{service="service-c",type="heapUsed"} ${memUsage.heapUsed}

# HELP process_cpu_usage_percent Process CPU usage percentage
# TYPE process_cpu_usage_percent gauge
process_cpu_usage_percent{service="service-c"} ${cpuUsage.toFixed(2)}
`;

  res.set('Content-Type', 'text/plain');
  res.send(metrics);
});

app.listen(port, () => {
  console.log(`[INFO] Service C started on port ${port}`);
});
