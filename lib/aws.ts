import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";

const REGION = process.env.AWS_REGION ?? "us-east-1";

export const TABLES = {
  approvals: process.env.WALLET_MEMORY_APPROVALS_TABLE ?? "wallet_memory_approvals",
};

let _ddb: DynamoDBDocumentClient | null = null;

/** ローカル開発では ~/.aws/credentials (aws login) をデフォルトプロバイダチェーンで使う。 */
export function ddb(): DynamoDBDocumentClient {
  if (_ddb) return _ddb;
  const raw = new DynamoDBClient({ region: REGION });
  _ddb = DynamoDBDocumentClient.from(raw, {
    marshallOptions: { removeUndefinedValues: true },
  });
  return _ddb;
}
