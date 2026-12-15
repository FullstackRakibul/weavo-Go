import JSZip from 'jszip';
import { DOTNET_PROJECT_FILES } from '../data/dotnetProjectFiles';

const README_CONTENT = `# MailRelay .NET 8 Enterprise Email API

Production-ready ASP.NET Core 8 Web API & Background Worker built with **MailKit** to replace legacy \`System.Net.Mail.SmtpClient\` implementations.

## Key Features
- **True Sender Masking (\`noreply@domain.com\`)**: Separates public \`From\` display name & masked address from the underlying SMTP authentication account (\`Sender\` / envelope).
- **Important Mail & Priority Headers**: Sets \`X-Priority\`, \`Importance\`, and \`X-Mail-Category\` headers for Outlook/Exchange/Gmail triage.
- **Non-Blocking Async Queue**: Bounded \`Channel<QueuedMailItem>\` + \`BackgroundService\` returns \`202 Accepted\` immediately.
- **Idempotency & Retries**: Prevents duplicate sends from worker retries and applies exponential backoff on transient SMTP errors.
- **API Key Auth & Rate Limiting**: Constant-time \`X-Api-Key\` verification and fixed-window rate limiting.

## Quick Start
1. Update \`appsettings.json\` (or use \`dotnet user-secrets\`) with your SMTP host, port, and auth credentials.
2. Restore and run:
   \`\`\`bash
   dotnet restore
   dotnet run
   \`\`\`
3. Open Swagger UI at \`https://localhost:5001/swagger\`.

## Domain Masking DNS Checklist (SPF / DKIM)
- Ensure your SMTP relay IP is authorized in the SPF TXT record of the masked domain (e.g. \`hameemgroup.com\`).
- Enable DKIM signing on your relay or Exchange/Office365 connector for the masked domain.
`;

export async function downloadDotNetSolutionZip(): Promise<void> {
  const zip = new JSZip();
  const root = zip.folder('MailRelay.Api');
  if (!root) return;

  for (const file of DOTNET_PROJECT_FILES) {
    root.file(file.path, file.content);
  }
  root.file('README.md', README_CONTENT);

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'MailRelay.Net8.Solution.zip';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
