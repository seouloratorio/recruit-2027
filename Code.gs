/**
 * 서울오라토리오 합창단 지원서 메일 발송 (Google Apps Script)
 * 지원서 페이지가 보낸 PDF를 받아 담당자 메일로 첨부 발송합니다.
 */

// 지원서를 받을 메일 주소 (테스트용. 운영 시 담당자 주소로 바꾸세요. 여러 명은 쉼표로 구분)
const RECIPIENT = 'skysong7788@naver.com';

// PDF 최대 크기 (바이트). Gmail 첨부 한도보다 작게 둡니다.
const MAX_PDF_BYTES = 15 * 1024 * 1024;

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (!d.pdf || !d.name || !d.mobile) throw new Error('필수 항목이 없습니다');
    const bytes = Utilities.base64Decode(d.pdf);
    if (bytes.length > MAX_PDF_BYTES) throw new Error('파일이 너무 큽니다');
    // PDF 파일인지 확인 (%PDF 로 시작)
    if (String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) !== '%PDF') throw new Error('PDF 형식이 아닙니다');

    const filename = String(d.filename || ('합창단지원서_' + d.name + '.pdf')).replace(/[\\/:*?"<>|]/g, '_');
    const pdf = Utilities.newBlob(bytes, 'application/pdf', filename);
    const when = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm');

    const opts = {
      to: RECIPIENT,
      subject: '[합창단 지원서] ' + clean(d.name) + ' (' + clean(d.mobile) + ')',
      htmlBody:
        '<p>서울오라토리오 합창단 온라인 지원서가 접수되었습니다.</p>' +
        '<table cellpadding="6" style="border-collapse:collapse;font-size:14px">' +
        row('성명', d.name) + row('생년월일', d.birth) + row('휴대폰', d.mobile) +
        row('E-mail', d.email) + row('접수 시각', when) +
        '</table><p>지원서 원본은 첨부된 PDF를 확인해 주세요.</p>',
      attachments: [pdf],
      name: '서울오라토리오 지원서'
    };
    if (isEmail(d.email)) opts.replyTo = d.email;  // 답장하면 지원자에게 바로 갑니다
    MailApp.sendEmail(opts);

    return json({ ok: true });
  } catch (err) {
    return json({ ok: false, error: String(err && err.message || err) });
  }
}

// 주소창에서 웹앱 URL을 열었을 때 동작 확인용
function doGet() {
  return ContentService.createTextOutput('서울오라토리오 지원서 수신 서버가 동작 중입니다.');
}

/**
 * 편집기에서 직접 실행하는 테스트 메일 발송.
 * 상단 함수 목록에서 testSend 를 고르고 ▶실행 을 누르세요. (첫 실행 시 권한 승인 필요)
 */
function testSend() {
  const html = '<h2>서울오라토리오 합창단 지원 신청서 (테스트)</h2><p>메일 발송 설정이 정상입니다.</p>';
  const pdf = Utilities.newBlob(html, 'text/html', 'test.html').getAs('application/pdf').setName('테스트_지원서.pdf');
  MailApp.sendEmail({
    to: RECIPIENT,
    subject: '[테스트] 서울오라토리오 지원서 메일 발송 확인',
    htmlBody: '<p>지원서 메일 발송 테스트입니다. 첨부 PDF가 보이면 설정이 끝났습니다.</p>',
    attachments: [pdf],
    name: '서울오라토리오 지원서'
  });
  Logger.log('테스트 메일을 ' + RECIPIENT + ' 로 보냈습니다. 남은 일일 발송량: ' + MailApp.getRemainingDailyQuota());
}

function clean(s) { return String(s == null ? '' : s).replace(/[\r\n<>]/g, ' ').slice(0, 100); }
function row(k, v) { return '<tr><th align="left" style="background:#F2EEE6;border:1px solid #ddd">' + k + '</th><td style="border:1px solid #ddd">' + clean(v) + '</td></tr>'; }
function isEmail(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || '')); }
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
