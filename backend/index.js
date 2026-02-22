const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();
const PORT = 4000;

app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/', (req, res) => {
  res.json({ status: "Backend API is running" });
});

// Fetch logs from Elasticsearch
app.get('/api/logs', async (req, res) => {
  try {
    const response = await axios.get('http://elasticsearch:9200/docker-logs-*/_search', {
      params: {
        size: 100,
        sort: '@timestamp:desc'
      }
    });

    const logs = response.data.hits.hits.map(hit => ({
      timestamp: hit._source['@timestamp'],
      service: hit._source['@log_name'],
      message: hit._source.log || hit._source.message || JSON.stringify(hit._source)
    }));

    res.json(logs);
  } catch (error) {
    console.error('Error fetching logs:', error.message);
    res.status(500).json({ error: 'Failed to fetch logs', details: error.message });
  }
});

// Fetch metrics from Prometheus
app.get('/api/metrics', async (req, res) => {
  try {
    // Fetch all metrics in parallel
    const [requestsRes, errorsRes, cpuRes, memoryRes, durationSumRes, durationCountRes, connectionsRes] = await Promise.all([
      axios.get('http://prometheus:9090/api/v1/query', { params: { query: 'http_requests_total' } }),
      axios.get('http://prometheus:9090/api/v1/query', { params: { query: 'http_requests_errors_total' } }),
      axios.get('http://prometheus:9090/api/v1/query', { params: { query: 'process_cpu_usage_percent' } }),
      axios.get('http://prometheus:9090/api/v1/query', { params: { query: 'process_memory_usage_bytes{type="heapUsed"}' } }),
      axios.get('http://prometheus:9090/api/v1/query', { params: { query: 'http_request_duration_seconds_sum' } }),
      axios.get('http://prometheus:9090/api/v1/query', { params: { query: 'http_request_duration_seconds_count' } }),
      axios.get('http://prometheus:9090/api/v1/query', { params: { query: 'active_connections' } })
    ]);

    // Build metrics object by service
    const metricsMap = {};

    // Process requests
    requestsRes.data.data.result.forEach(metric => {
      const service = metric.metric.service;
      if (!metricsMap[service]) metricsMap[service] = { service, requests: 0, errors: 0, cpu: 0, memory: 0, avgResponseTime: 0, activeConnections: 0 };
      metricsMap[service].requests = parseInt(metric.value[1]) || 0;
    });

    // Process errors
    errorsRes.data.data.result.forEach(metric => {
      const service = metric.metric.service;
      if (!metricsMap[service]) metricsMap[service] = { service, requests: 0, errors: 0, cpu: 0, memory: 0, avgResponseTime: 0, activeConnections: 0 };
      metricsMap[service].errors = parseInt(metric.value[1]) || 0;
    });

    // Process CPU
    cpuRes.data.data.result.forEach(metric => {
      const service = metric.metric.service;
      if (!metricsMap[service]) metricsMap[service] = { service, requests: 0, errors: 0, cpu: 0, memory: 0, avgResponseTime: 0, activeConnections: 0 };
      metricsMap[service].cpu = parseFloat(metric.value[1]).toFixed(2);
    });

    // Process Memory
    memoryRes.data.data.result.forEach(metric => {
      const service = metric.metric.service;
      if (!metricsMap[service]) metricsMap[service] = { service, requests: 0, errors: 0, cpu: 0, memory: 0, avgResponseTime: 0, activeConnections: 0 };
      metricsMap[service].memory = (parseInt(metric.value[1]) / 1024 / 1024).toFixed(2); // Convert to MB
    });

    // Process Response Time - Calculate average from sum and count
    const durationSumMap = {};
    durationSumRes.data.data.result.forEach(metric => {
      const service = metric.metric.service;
      durationSumMap[service] = parseFloat(metric.value[1]);
    });

    durationCountRes.data.data.result.forEach(metric => {
      const service = metric.metric.service;
      if (!metricsMap[service]) metricsMap[service] = { service, requests: 0, errors: 0, cpu: 0, memory: 0, avgResponseTime: 0, activeConnections: 0 };
      
      const count = parseFloat(metric.value[1]);
      const sum = durationSumMap[service] || 0;
      
      // Calculate average: (sum / count) * 1000 to convert to ms
      if (count > 0 && sum > 0) {
        metricsMap[service].avgResponseTime = ((sum / count) * 1000).toFixed(0);
      } else {
        metricsMap[service].avgResponseTime = 0;
      }
    });

    // Process Active Connections
    connectionsRes.data.data.result.forEach(metric => {
      const service = metric.metric.service;
      if (!metricsMap[service]) metricsMap[service] = { service, requests: 0, errors: 0, cpu: 0, memory: 0, avgResponseTime: 0, activeConnections: 0 };
      metricsMap[service].activeConnections = parseInt(metric.value[1]) || 0;
    });

    const metrics = Object.values(metricsMap);
    res.json(metrics);
  } catch (error) {
    console.error('Error fetching metrics:', error.message);
    res.status(500).json({ error: 'Failed to fetch metrics', details: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Backend API is running on port ${PORT}`);
});
