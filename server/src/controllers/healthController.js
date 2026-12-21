import { databaseStatus } from '../config/database.js';
import { healthResponse } from './healthResponse.js';

export function createHealthController(getDatabaseStatus = databaseStatus) {
  return (_request, response) => {
    const result = healthResponse(getDatabaseStatus());
    response.status(result.statusCode).json(result.body);
  };
}

export const getHealth = createHealthController();
