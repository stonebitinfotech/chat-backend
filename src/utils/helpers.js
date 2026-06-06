const parseUserAgent = (ua = '') => {
  const browsers = [
    { name: 'Chrome', regex: /Chrome\/([0-9.]+)/ },
    { name: 'Firefox', regex: /Firefox\/([0-9.]+)/ },
    { name: 'Safari', regex: /Version\/([0-9.]+).*Safari/ },
    { name: 'Edge', regex: /Edg\/([0-9.]+)/ },
    { name: 'IE', regex: /MSIE ([0-9.]+)/ },
  ];
  const oss = [
    { name: 'Windows', regex: /Windows NT ([0-9.]+)/ },
    { name: 'macOS', regex: /Mac OS X ([0-9._]+)/ },
    { name: 'Linux', regex: /Linux/ },
    { name: 'Android', regex: /Android ([0-9.]+)/ },
    { name: 'iOS', regex: /iPhone OS ([0-9_]+)/ },
  ];

  let browser = 'Unknown', browserVersion = '';
  for (const b of browsers) {
    const m = ua.match(b.regex);
    if (m) { browser = b.name; browserVersion = m[1]; break; }
  }

  let os = 'Unknown', osVersion = '';
  for (const o of oss) {
    const m = ua.match(o.regex);
    if (m) { os = o.name; osVersion = m[1]?.replace(/_/g, '.') || ''; break; }
  }

  const isMobile = /Mobile|Android|iPhone|iPad/.test(ua);
  const isTablet = /iPad|Tablet/.test(ua);
  const device = isTablet ? 'tablet' : isMobile ? 'mobile' : 'desktop';

  const language = ua.match(/;.*?([a-z]{2}-[A-Z]{2}|\ben\b)/)?.[1] || 'en';

  return { browser, browserVersion, os, osVersion, device, language };
};

const generateVisitorId = () => {
  return `v_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

const formatBytes = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
};

const formatDuration = (seconds) => {
  if (seconds < 60) return `${Math.round(seconds)}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${Math.round(seconds % 60)}s`;
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
};

module.exports = { parseUserAgent, generateVisitorId, formatBytes, formatDuration };
