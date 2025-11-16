/**
 * Welcome to Cloudflare Workers! This is your first worker.
 *
 * - Run `npm run dev` in your terminal to start a development server
 * - Open a browser tab at http://localhost:8787/ to see your worker in action
 * - Run `npm run deploy` to publish your worker
 *
 * Learn more at https://developers.cloudflare.com/workers/
 */

export default {
	async fetch(request, env, ctx) {
/*
The HTTP response body should contain: “${EMAIL} authenticated at ${TIMESTAMP} from
${COUNTRY}”
${COUNTRY} should be an HTML link that when clicked navigates to
tunnel.yourwebsite.com/secure/${COUNTRY} and displays the appropriate country flag.
*/
/*
Debug purpose to print all request headers.

	let headersHtml = "<h1>Request Headers:</h1><ul>";

	for (const [key, value] of request.headers.entries()) {
		headersHtml += `<li><strong>${key}:</strong> ${value}</li>`;
	}

	headersHtml += "</ul>";
*/
	const headersHtml = "";
	
    const url = new URL(request.url);
    const pathname = url.pathname;

    //
    // 1) /secure → HTML로 이메일, 시간, 국가정보 출력
    //
    if (pathname === "/secure" || pathname === "/secure/") {
      // Cloudflare Access가 제공하는 로그인 이메일 값
      const email =
        request.headers.get("cf-access-authenticated-user-email") || "ACCESS_HEADER_MISSING_ERROR: Contact Admin";

      // Cloudflare edge가 자동으로 붙여주는 국가코드
      const country =
        request.cf?.country ||
        request.headers.get("cf-ipcountry") ||
        "ZZ";

      // 인증된 시각
      const timestamp = new Date().toISOString();

      const html = `
        <!doctype html>
        <html lang="en">
          <head>
            <meta charset="utf-8" />
            <title>Secure Info</title>
            <style>
              body { font-family: Arial; padding: 20px; }
              a { text-decoration: none; color: blue; }
            </style>
          </head>
          <body>
            <p>
              <strong>${email}</strong> authenticated at 
              <strong>${timestamp}</strong> from 
              <a href="/secure/${country}">${country}</a>
            </p>
            ${headersHtml}
          </body>
        </html>
      `;

      return new Response(html, {
        headers: {
          "content-type": "text/html; charset=utf-8"
        }
      });
    }

    //
    // 2) /secure/{COUNTRY} → 나라 깃발 이미지 반환 (image/png)
    //
    const match = pathname.match(/^\/secure\/([A-Za-z]{2})\/?$/);
    if (match) {
      const code = match[1].toLowerCase();
      const objectKey = `${code}.png`;

      // R2 flags bucket에서 이미지 찾기
      const file = await env.flags.get(objectKey);

      if (!file) {
        objectKey = "zz.png";
        file = await env.flags.get(objectKey);
      }

      return new Response(file.body, {
        headers: {
          "content-type": "image/png",
          "cache-control": "public, max-age=3600"
        }
      });
    }

    //
    // 3) 기타 경로
    //
    return new Response("Not Found", { status: 404 });
  }
};
