export interface HealthResponse {
  status: string;
  service: string;
  version: string;
  environment: string;
  python_version: string;
  timestamp: string;
}
