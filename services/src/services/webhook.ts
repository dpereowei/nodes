import axios, { AxiosError } from "axios";
import { logger } from "./logger";

const envN8NWebhookUrl = process.env.N8N_WEBHOOK_URL;

if (!envN8NWebhookUrl) {
  throw new Error("N8N_WEBHOOK_URL is not set");
}

const N8N_WEBHOOK_URL: string = envN8NWebhookUrl;

const MAX_RETRIES = 3;
const BASE_DELAY_MS = 300;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function emitWebhook(
  event: string,
  payload: any,
  correlationId: string,
): Promise<void> {
  let attempt = 0;
  let lastError: unknown;

  while (attempt < MAX_RETRIES) {
    try {
      await axios.post(
        N8N_WEBHOOK_URL,
        { event, payload },
        {
          timeout: 3000,
          headers: {
            "Content-Type": "application/json",
            "X-Correlation-Id": correlationId,
          },
        },
      );
      return;
    } catch (err) {
      lastError = err;
      attempt++;

      const axiosErr = err as AxiosError;

      logger.error({
        msg: `Failed to emit webhook: ${axiosErr.message}`,
        attempt,
        status: axiosErr.response?.status,
        correlationId,
      });

      if (attempt < MAX_RETRIES) {
        const backoff = BASE_DELAY_MS * Math.pow(2, attempt - 1);
        await sleep(backoff);
      }
    }
  }

  throw new Error(
    `Webhook delivery failed after ${MAX_RETRIES} attempts: ${
      (lastError as Error)?.message ?? "Unknown error"
    }`,
  );
}
