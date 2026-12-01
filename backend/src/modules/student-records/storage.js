import { S3Client, HeadBucketCommand, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { fail } from "../../errors.js";

export function bucketStorage(env, prefix = "") {
  const setting = (name) => env[prefix + "S3_" + name];
  const endpoint = setting("ENDPOINT"), Bucket = setting("BUCKET");
  if (!endpoint || !Bucket || !setting("ACCESS_KEY_ID") || !setting("SECRET_ACCESS_KEY")) return null;
  const url = new URL(endpoint);
  if (url.protocol !== "https:") throw new Error("Endpoint bucket harus memakai HTTPS.");
  const client = new S3Client({
    endpoint, region: setting("REGION") || "auto",
    credentials: { accessKeyId: setting("ACCESS_KEY_ID"), secretAccessKey: setting("SECRET_ACCESS_KEY") },
    requestChecksumCalculation: "WHEN_REQUIRED",
  });
  return {
    origin: `https://${Bucket}.${url.host}`,
    check: () => client.send(new HeadBucketCommand({ Bucket })),
    put: (Key, Body, ContentType) => client.send(new PutObjectCommand({ Bucket, Key, Body, ContentType })),
    remove: (Key) => client.send(new DeleteObjectCommand({ Bucket, Key })),
    async get(Key) {
      const { Body } = await client.send(new GetObjectCommand({ Bucket, Key }));
      return Buffer.from(await Body.transformToByteArray());
    },
    sign(Key, name) {
      const input = { Bucket, Key };
      if (name) input.ResponseContentDisposition = "attachment; filename*=UTF-8''" + encodeURIComponent(name).replace(/['()*]/g, c => "%" + c.charCodeAt(0).toString(16));
      return getSignedUrl(client, new GetObjectCommand(input), { expiresIn: 300 });
    },
  };
}

export function requireStorage(config) {
  if (!config.storage) fail(503, "STORAGE_UNAVAILABLE", "Penyimpanan dokumen belum dikonfigurasi.");
  return config.storage;
}
