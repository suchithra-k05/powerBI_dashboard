import { SecretManagerServiceClient } from '@google-cloud/secret-manager';

let cachedApiKey: string | null = null;
let secretClient: SecretManagerServiceClient | null = null;

/**
 * Retrieves the Gemini API key securely.
 * Checks process.env.GEMINI_API_KEY first (AI Studio & Cloud Run environment injection).
 * If not found, attempts to read from Google Cloud Secret Manager.
 */
export async function getGeminiApiKey(): Promise<string> {
  if (cachedApiKey) {
    return cachedApiKey;
  }

  // 1. Check environment variable (Standard in AI Studio and Cloud Run with Secret mount)
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY') {
    cachedApiKey = process.env.GEMINI_API_KEY;
    return cachedApiKey;
  }

  // 2. Attempt Secret Manager retrieval if GCP Project or Secret Name is configured
  const projectId = process.env.GCP_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT || process.env.FIREBASE_PROJECT_ID;
  const secretName = process.env.GEMINI_SECRET_NAME || 'gemini-api-key';

  if (projectId) {
    try {
      if (!secretClient) {
        secretClient = new SecretManagerServiceClient();
      }
      const name = `projects/${projectId}/secrets/${secretName}/versions/latest`;
      console.log(`[SecretManager] Accessing secret: ${name}`);
      const [version] = await secretClient.accessSecretVersion({ name });
      const payload = version.payload?.data?.toString();
      if (payload) {
        cachedApiKey = payload.trim();
        return cachedApiKey;
      }
    } catch (err: any) {
      console.warn(`[SecretManager] Could not retrieve secret from GCP Secret Manager (${err.message}). Falling back.`);
    }
  }

  // 3. Fallback check for any GEMINI_API_KEY definition
  if (process.env.GEMINI_API_KEY) {
    cachedApiKey = process.env.GEMINI_API_KEY;
    return cachedApiKey;
  }

  throw new Error(
    'Gemini API key is not configured. Please set the GEMINI_API_KEY environment variable or configure Google Cloud Secret Manager.'
  );
}
