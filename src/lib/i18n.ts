import type { AppLanguage } from '../types';

export interface UiStrings {
  brandTitle: string;
  brandSub: string;
  shopName: string;
  shopSub: string;
  navToday: string;
  navInbox: string;
  navCustomers: string;
  navReminders: string;
  navSettings: string;
  railFooter: string;
  demoTag: string;
  demoDesc: string;
  trySamplesBtn: string;
  tapAndSpeak: string;
  listeningNow: string;
  understandingNow: string;
  tapSpeakHint: string;
  listeningHint: string;
  understandingHint: string;
  savedToast: string;
  modelSectionLabel: string;
  modelNotDownloaded: string;
  modelDownloading: string;
  modelReady: string;
  modelError: string;
  modelReadyDesc: string;
  modelOfflineDesc: string;
  downloadModel: string;
  statTotalOutstanding: string;
  statCustomersOwing: string;
  statDueToday: string;
  statCollectedWeek: string;
  chart30Days: string;
  chartTop5: string;
  chartAgeing: string;
  timeSavedTitle: string;
  timeSavedZeroTyping: string;
  recentActivityTitle: string;
  viewAllLedgers: string;
  byVoice: string;
  typedSample: string;
  paymentReceived: string;
  creditGiven: string;
  // Voice Inbox
  inboxTitle: string;
  inboxDesc: string;
  newRecording: string;
  stopRecording: string;
  samplePhrases: string;
  inboxEmptyTitle: string;
  inboxEmptyDesc: string;
  playAudio: string;
  confirmBtn: string;
  transcribeBtn: string;
  // Customers / Kadan
  customersTitle: string;
  customersDesc: string;
  filterAll: string;
  filterOwes: string;
  filterOverdue: string;
  filterSettled: string;
  lastPayment: string;
  noneYet: string;
  remindBtn: string;
  whatsappBtn: string;
  ledgerBtn: string;
  currentBalance: string;
  speakEntry: string;
  remindTomorrow: string;
  whatsappDraft: string;
  ledgerHistory: string;
  // Reminders
  remindersTitle: string;
  remindersDesc: string;
  enableNotif: string;
  noPendingReminders: string;
  overdueLabel: string;
  dueTodayLabel: string;
  snoozeTomorrow: string;
  markDone: string;
  completedTitle: string;
  // Settings
  settingsTitle: string;
  settingsDesc: string;
  displayLangTitle: string;
  displayLangDesc: string;
  agentLangTitle: string;
  agentLangDesc: string;
  whisperModelTitle: string;
  upiTitle: string;
  upiDesc: string;
  savedUpiLabel: string;
  upiNotSet: string;
  pasteUpiBtn: string;
  speakUpiBtn: string;
  useSampleUpiBtn: string;
  clearBtn: string;
  exportResetTitle: string;
  exportResetDesc: string;
  exportCsvBtn: string;
  resetDemoBtn: string;
  confirmResetBtn: string;
  cancelBtn: string;
  // Confirmation Modal
  yesBtn: string;
  yesSub: string;
  noBtn: string;
  noSub: string;
  readAloudBtn: string;
  whatToChange: string;
  discardEntry: string;
  backBtn: string;
  doneBtn: string;
}

const EN: UiStrings = {
  brandTitle: 'Kanakku',
  brandSub: 'Voice Credit Notebook',
  shopName: 'Murugan Stores',
  shopSub: 'Coimbatore Provision Store',
  navToday: 'Today',
  navInbox: 'Voice inbox',
  navCustomers: 'Customers',
  navReminders: 'Reminders',
  navSettings: 'Settings',
  railFooter: '100% Offline · On-device IndexedDB & Whisper',
  demoTag: 'Demo data',
  demoDesc: 'Seeded store history (12 customers, 30 days). Shown until your first real voice entry.',
  trySamplesBtn: 'Try sample phrases',
  tapAndSpeak: 'Tap and speak',
  listeningNow: 'Listening... speak now',
  understandingNow: 'Listening / Understanding...',
  tapSpeakHint: 'Tap and speak in English, Tanglish, or Hindi (e.g. "Selvi akka, 180 rupees, kadan")',
  listeningHint: 'Tap again or pause 1.5s to save offline immediately',
  understandingHint: 'Transcribing your recording privately on device...',
  savedToast: 'Saved ✓',
  modelSectionLabel: 'ON-DEVICE WHISPER SPEECH MODEL',
  modelNotDownloaded: 'Model not downloaded',
  modelDownloading: 'Downloading',
  modelReady: 'Ready, works offline',
  modelError: 'Model download paused',
  modelReadyDesc: 'Running offline in browser · No cloud audio uploads.',
  modelOfflineDesc: 'Audio recordings save to IndexedDB immediately even before the model downloads.',
  downloadModel: 'Download model',
  statTotalOutstanding: 'Total outstanding',
  statCustomersOwing: 'Customers owing',
  statDueToday: 'Due today',
  statCollectedWeek: 'Collected this week',
  chart30Days: 'Outstanding over last 30 days',
  chartTop5: 'Top 5 debtors',
  chartAgeing: 'Ageing buckets (0–7, 8–30, 30+ days)',
  timeSavedTitle: 'Time saved',
  timeSavedZeroTyping: 'Zero typing screens — every action is a tap or spoken sentence.',
  recentActivityTitle: 'Recent activity',
  viewAllLedgers: 'View all ledgers',
  byVoice: 'by voice',
  typedSample: 'typed sample',
  paymentReceived: 'Payment received',
  creditGiven: 'Credit given',
  inboxTitle: 'Voice inbox',
  inboxDesc: 'Offline audio recordings are kept safely in IndexedDB until confirmed.',
  newRecording: 'New recording',
  stopRecording: 'Stop recording',
  samplePhrases: 'Sample phrases',
  inboxEmptyTitle: 'No pending recordings in your Voice Inbox',
  inboxEmptyDesc: 'Tap "New recording" or try a sample phrase to preview the confirmation flow.',
  playAudio: 'Play audio',
  confirmBtn: 'Confirm',
  transcribeBtn: 'Transcribe',
  customersTitle: 'Customers',
  customersDesc: 'One-tap customer ledgers, reminders, and prefilled WhatsApp balance links — zero typing.',
  filterAll: 'All',
  filterOwes: 'Owes',
  filterOverdue: '30+ days overdue',
  filterSettled: 'Settled',
  lastPayment: 'Last payment',
  noneYet: 'None yet',
  remindBtn: 'Remind',
  whatsappBtn: 'WhatsApp',
  ledgerBtn: 'Ledger',
  currentBalance: 'Current balance',
  speakEntry: 'Speak entry',
  remindTomorrow: 'Remind tomorrow',
  whatsappDraft: 'WhatsApp draft',
  ledgerHistory: 'Ledger history',
  remindersTitle: 'Reminders',
  remindersDesc: 'Local notifications and prefilled WhatsApp links (never auto-sent).',
  enableNotif: 'Enable local notifications',
  noPendingReminders: 'No pending reminders',
  overdueLabel: 'Overdue',
  dueTodayLabel: 'Due today',
  snoozeTomorrow: 'Snooze tomorrow',
  markDone: 'Mark done',
  completedTitle: 'Completed',
  settingsTitle: 'Settings',
  settingsDesc: 'All store records live 100% locally in your browser IndexedDB — no backend servers or API keys.',
  displayLangTitle: 'Display Text Language',
  displayLangDesc: 'Choose the language used for all dashboard text, menus, and labels.',
  agentLangTitle: 'Agent Response & Voice Language',
  agentLangDesc: 'Choose the language the assistant speaks back in and listens for.',
  whisperModelTitle: 'On-Device Whisper Model',
  upiTitle: 'Store UPI ID',
  upiDesc: 'Included in WhatsApp payment links (no typing)',
  savedUpiLabel: 'Saved UPI ID',
  upiNotSet: 'Not set (WhatsApp draft omits upi:// link)',
  pasteUpiBtn: 'Paste UPI from Clipboard',
  speakUpiBtn: 'Speak UPI ID',
  useSampleUpiBtn: 'Use sample (muruganstores@okicici)',
  clearBtn: 'Clear',
  exportResetTitle: 'Export CSV & Reset Demo Data',
  exportResetDesc: 'Download an Excel-ready UTF-8 CSV of all customers and ledger entries, or restore the 12 seeded demo customers.',
  exportCsvBtn: 'Export CSV',
  resetDemoBtn: 'Reset demo data',
  confirmResetBtn: 'Confirm reset',
  cancelBtn: 'Cancel',
  yesBtn: 'Yes',
  yesSub: 'Confirm & save',
  noBtn: 'No',
  noSub: 'Change a field',
  readAloudBtn: 'Read aloud',
  whatToChange: 'What should be changed?',
  discardEntry: 'Discard entry',
  backBtn: 'Back',
  doneBtn: 'Done',
};

const TA: UiStrings = {
  brandTitle: 'கணக்கு',
  brandSub: 'குரல் கடன் குறிப்பேடு',
  shopName: 'முருகன் ஸ்டோர்ஸ்',
  shopSub: 'கோயம்புத்தூர் மளிகை கடை',
  navToday: 'இன்று',
  navInbox: 'குரல் பெட்டி',
  navCustomers: 'வாடிக்கையாளர்',
  navReminders: 'நினைவூட்டல்',
  navSettings: 'அமைப்புகள்',
  railFooter: '100% ஆஃப்லைன் · சாதனத்தில் இயங்கும்',
  demoTag: 'மாதிரி தரவு',
  demoDesc: '12 வாடிக்கையாளர்கள், 30 நாட்கள் கணக்கு. முதல் குரல் பதிவுக்குப் பிறகு மறையும்.',
  trySamplesBtn: 'மாதிரி வாக்கியம் முயற்சி செய்',
  tapAndSpeak: 'தட்டிப் பேசுங்கள்',
  listeningNow: 'பேசுங்கள்... கேட்கிறது',
  understandingNow: 'புரிந்துகொள்கிறது...',
  tapSpeakHint: 'தமிழ், ஆங்கிலம் அல்லது தங்கிலீஷில் பேசுங்கள் (எ.கா. "Selvi akka, 180 rupees, kadan")',
  listeningHint: 'நிறுத்த மீண்டும் தட்டவும் அல்லது 1.5 விநாடி அமைதியாக இருக்கவும்',
  understandingHint: 'உங்கள் குரல் சாதனத்தில் உரையாக மாற்றப்படுகிறது...',
  savedToast: 'சேமிக்கப்பட்டது ✓',
  modelSectionLabel: 'குரல் மாதிரி · WHISPER',
  modelNotDownloaded: 'மாதிரி பதிவிறக்கப்படவில்லை',
  modelDownloading: 'பதிவிறக்குகிறது',
  modelReady: 'ஆஃப்லைன் தயார்',
  modelError: 'பதிவிறக்கம் நின்றது',
  modelReadyDesc: 'உலாவியில் ஆஃப்லைனில் இயங்குகிறது · மேகக்கணிக்கு அனுப்பாது.',
  modelOfflineDesc: 'மாதிரி பதிவிறக்கம் இல்லாமலும் குரல் பதிவுகள் உடனே சேமிக்கப்படும்.',
  downloadModel: 'மாதிரி பதிவிறக்கு',
  statTotalOutstanding: 'மொத்த பாக்கி',
  statCustomersOwing: 'கடன் உள்ளவர்கள்',
  statDueToday: 'இன்று வரவேண்டியது',
  statCollectedWeek: 'இந்த வார வசூல்',
  chart30Days: 'கடந்த 30 நாட்கள் பாக்கி',
  chartTop5: 'முதல் 5 கடனாளிகள்',
  chartAgeing: 'கால அளவு நிலுவை (0–7, 8–30, 30+ நாட்கள்)',
  timeSavedTitle: 'மிச்சமான நேரம்',
  timeSavedZeroTyping: 'தட்டச்சுத் திரை இல்லை — எல்லாம் தட்டுதல் அல்லது குரல் மட்டுமே.',
  recentActivityTitle: 'சமீபத்திய பதிவுகள்',
  viewAllLedgers: 'அனைத்து கணக்குகள்',
  byVoice: 'குரல் பதிவு',
  typedSample: 'மாதிரி வாக்கியம்',
  paymentReceived: 'வரவு (திரும்ப கொடுத்தாங்க)',
  creditGiven: 'கடன் பதிவு',
  inboxTitle: 'குரல் பெட்டி',
  inboxDesc: 'உறுதிப்படுத்தப்படும் வரை ஆஃப்லைன் குரல் பதிவுகள் பாதுகாப்பாக இருக்கும்.',
  newRecording: 'புதிய குரல் பதிவு',
  stopRecording: 'நிறுத்து',
  samplePhrases: 'மாதிரி வாக்கியங்கள்',
  inboxEmptyTitle: 'நிலுவையில் குரல் பதிவுகள் இல்லை',
  inboxEmptyDesc: 'தொடங்க "புதிய குரல் பதிவு" அல்லது மாதிரி வாக்கியத்தைத் தட்டவும்.',
  playAudio: 'குரல் கேள்',
  confirmBtn: 'உறுதிப்படுத்து',
  transcribeBtn: 'உரையாக்கு',
  customersTitle: 'வாடிக்கையாளர்கள்',
  customersDesc: 'ஒரு தட்டில் கணக்கு, நினைவூட்டல், மற்றும் வாட்ஸ்அப் செய்தி.',
  filterAll: 'அனைவரும்',
  filterOwes: 'பாக்கி உள்ளவர்கள்',
  filterOverdue: '30+ நாள் தாமதம்',
  filterSettled: 'தீர்ந்தது',
  lastPayment: 'கடைசி வரவு',
  noneYet: 'இல்லை',
  remindBtn: 'நினைவூட்டு',
  whatsappBtn: 'வாட்ஸ்அப்',
  ledgerBtn: 'கணக்கு',
  currentBalance: 'தற்போதைய பாக்கி',
  speakEntry: 'குரல் பதிவு',
  remindTomorrow: 'நாளை நினைவூட்டு',
  whatsappDraft: 'வாட்ஸ்அப் செய்தி',
  ledgerHistory: 'கணக்கு வரலாறு',
  remindersTitle: 'நினைவூட்டல்கள்',
  remindersDesc: 'உள்ளூர் அறிவிப்புகள் மற்றும் வாட்ஸ்அப் இணைப்புகள்.',
  enableNotif: 'அறிவிப்பு அனுமதி',
  noPendingReminders: 'நினைவூட்டல்கள் இல்லை',
  overdueLabel: 'தாமதம்',
  dueTodayLabel: 'இன்று',
  snoozeTomorrow: 'நாளைக்கு மாற்று',
  markDone: 'முடிந்தது',
  completedTitle: 'முடிந்தவை',
  settingsTitle: 'அமைப்புகள்',
  settingsDesc: 'அனைத்து தரவும் உங்கள் உலாவியில் மட்டுமே உள்ளது.',
  displayLangTitle: 'திரை எழுத்து மொழி',
  displayLangDesc: 'பலகை மற்றும் மெனுக்களில் காட்டப்படும் எழுத்து மொழியைத் தேர்ந்தெடுக்கவும்.',
  agentLangTitle: 'உதவியாளர் பதில் & குரல் மொழி',
  agentLangDesc: 'உதவியாளர் பேசும் மற்றும் கேட்கும் மொழியைத் தேர்ந்தெடுக்கவும்.',
  whisperModelTitle: 'Whisper குரல் மாதிரி',
  upiTitle: 'கடை UPI முகவரி',
  upiDesc: 'வாட்ஸ்அப் இணைப்பில் சேர்க்கப்படும்',
  savedUpiLabel: 'சேமிக்கப்பட்ட UPI ID',
  upiNotSet: 'அமைக்கப்படவில்லை',
  pasteUpiBtn: 'கிளிப்போர்டிலிருந்து ஒட்டு',
  speakUpiBtn: 'குரலில் சொல்',
  useSampleUpiBtn: 'மாதிரி UPI பயன்படுத்து',
  clearBtn: 'நீக்கு',
  exportResetTitle: 'CSV ஏற்றுமதி & தரவு மீட்டமைப்பு',
  exportResetDesc: 'வாடிக்கையாளர் கணக்குகளை CSV கோப்பாகப் பதிவிறக்கவும்.',
  exportCsvBtn: 'CSV பதிவிறக்கு',
  resetDemoBtn: 'மாதிரி தரவு மீட்டமை',
  confirmResetBtn: 'உறுதி செய்',
  cancelBtn: 'ரத்து',
  yesBtn: 'ஆமா',
  yesSub: 'சேமி',
  noBtn: 'இல்ல',
  noSub: 'மாற்று',
  readAloudBtn: 'மீண்டும் கேள்',
  whatToChange: 'என்ன மாத்தணும்?',
  discardEntry: 'வேண்டாம் · நீக்கு',
  backBtn: 'திரும்பு',
  doneBtn: 'முடிந்தது',
};

const HI: UiStrings = {
  brandTitle: 'कणक्कु',
  brandSub: 'आवाज़ उधार बही',
  shopName: 'मुरुगन स्टोर्स',
  shopSub: 'कोयंबटूर किराना स्टोर',
  navToday: 'आज',
  navInbox: 'वॉइस इनबॉक्स',
  navCustomers: 'ग्राहक',
  navReminders: 'रिमाइंडर',
  navSettings: 'सेटिंग्स',
  railFooter: '100% ऑफ़लाइन · डिवाइस पर सुरक्षित',
  demoTag: 'डेमो डेटा',
  demoDesc: '12 ग्राहक और 30 दिन का हिसाब। पहली असली आवाज़ एंट्री तक दिखाया जाएगा।',
  trySamplesBtn: 'सैंपल वाक्य आज़माएँ',
  tapAndSpeak: 'टैप करें और बोलें',
  listeningNow: 'सुन रहा हूँ... बोलें',
  understandingNow: 'समझ रहा हूँ...',
  tapSpeakHint: 'हिंदी, इंग्लिश या तंगलिश में बोलें (जैसे "Selvi akka, 180 rupees, kadan")',
  listeningHint: 'बंद करने के लिए फिर टैप करें या 1.5 सेकंड रुकें',
  understandingHint: 'आपकी आवाज़ डिवाइस पर बदली जा रही है...',
  savedToast: 'सेव हो गया ✓',
  modelSectionLabel: 'ऑन-डिवाइस WHISPER स्पीच मॉडल',
  modelNotDownloaded: 'मॉडल डाउनलोड नहीं है',
  modelDownloading: 'डाउनलोड हो रहा है',
  modelReady: 'तैयार, ऑफ़लाइन काम करता है',
  modelError: 'डाउनलोड रुका',
  modelReadyDesc: 'ब्राउज़र में ऑफ़लाइन चल रहा है · कोई क्लाउड अपलोड नहीं।',
  modelOfflineDesc: 'मॉडल डाउनलोड से पहले भी आपकी आवाज़ तुरंत सेव हो जाती है।',
  downloadModel: 'मॉडल डाउनलोड करें',
  statTotalOutstanding: 'कुल बकाया',
  statCustomersOwing: 'बकाया ग्राहक',
  statDueToday: 'आज देय',
  statCollectedWeek: 'इस सप्ताह वसूली',
  chart30Days: 'पिछले 30 दिनों का बकाया',
  chartTop5: 'शीर्ष 5 बकायादार',
  chartAgeing: 'अवधि अनुसार बकाया (0–7, 8–30, 30+ दिन)',
  timeSavedTitle: 'बचा हुआ समय',
  timeSavedZeroTyping: 'कोई टाइपिंग स्क्रीन नहीं — हर काम टैप या आवाज़ से।',
  recentActivityTitle: 'हाल की गतिविधियाँ',
  viewAllLedgers: 'सभी खाते देखें',
  byVoice: 'आवाज़ से',
  typedSample: 'टाइप सैंपल',
  paymentReceived: 'भुगतान प्राप्त',
  creditGiven: 'उधार दिया',
  inboxTitle: 'वॉइस इनबॉक्स',
  inboxDesc: 'पुष्टि होने तक ऑफ़लाइन ऑडियो रिकॉर्डिंग सुरक्षित रहती हैं।',
  newRecording: 'नई रिकॉर्डिंग',
  stopRecording: 'रिकॉर्डिंग रोकें',
  samplePhrases: 'सैंपल वाक्य',
  inboxEmptyTitle: 'वॉइस इनबॉक्स में कोई पेंडिंग रिकॉर्डिंग नहीं है',
  inboxEmptyDesc: 'शुरू करने के लिए "नई रिकॉर्डिंग" या सैंपल वाक्य दबाएँ।',
  playAudio: 'ऑडियो सुनें',
  confirmBtn: 'पुष्टि करें',
  transcribeBtn: 'टेक्स्ट बनाएँ',
  customersTitle: 'ग्राहक',
  customersDesc: 'एक टैप में खाता, रिमाइंडर और व्हाट्सएप लिंक — बिना टाइपिंग।',
  filterAll: 'सभी',
  filterOwes: 'बकाया',
  filterOverdue: '30+ दिन देर',
  filterSettled: 'चुकता',
  lastPayment: 'आखिरी भुगतान',
  noneYet: 'अभी नहीं',
  remindBtn: 'रिमाइंडर',
  whatsappBtn: 'व्हाट्सएप',
  ledgerBtn: 'खाता',
  currentBalance: 'वर्तमान बकाया',
  speakEntry: 'बोलकर लिखें',
  remindTomorrow: 'कल याद दिलाएँ',
  whatsappDraft: 'व्हाट्सएप संदेश',
  ledgerHistory: 'खाता इतिहास',
  remindersTitle: 'रिमाइंडर',
  remindersDesc: 'लोकल नोटिफिकेशन और पहले से तैयार व्हाट्सएप लिंक।',
  enableNotif: 'नोटिफिकेशन चालू करें',
  noPendingReminders: 'कोई पेंडिंग रिमाइंडर नहीं',
  overdueLabel: 'विलंबित',
  dueTodayLabel: 'आज देय',
  snoozeTomorrow: 'कल के लिए टालें',
  markDone: 'पूर्ण करें',
  completedTitle: 'पूर्ण',
  settingsTitle: 'सेटिंग्स',
  settingsDesc: 'सारा डेटा 100% आपके ब्राउज़र में ही सुरक्षित रहता है — कोई सर्वर या API कुंजी नहीं।',
  displayLangTitle: 'डिस्प्ले टेक्स्ट भाषा',
  displayLangDesc: 'डैशबोर्ड, मेनू और लेबल दिखाने के लिए भाषा चुनें।',
  agentLangTitle: 'एजेंट जवाब और आवाज़ भाषा',
  agentLangDesc: 'चुनें कि सहायक किस भाषा में बोलकर जवाब दे और सुने।',
  whisperModelTitle: 'ऑन-डिवाइस Whisper मॉडल',
  upiTitle: 'स्टोर UPI ID',
  upiDesc: 'व्हाट्सएप पेमेंट लिंक में जोड़ा जाएगा',
  savedUpiLabel: 'सेव की गई UPI ID',
  upiNotSet: 'सेट नहीं है',
  pasteUpiBtn: 'क्लिपबोर्ड से पेस्ट करें',
  speakUpiBtn: 'बोलकर UPI बताएँ',
  useSampleUpiBtn: 'सैंपल उपयोग करें (muruganstores@okicici)',
  clearBtn: 'हटाएँ',
  exportResetTitle: 'CSV एक्सपोर्ट और डेमो डेटा रीसेट',
  exportResetDesc: 'सभी ग्राहकों और लेन-देन की CSV फ़ाइल डाउनलोड करें।',
  exportCsvBtn: 'CSV एक्सपोर्ट करें',
  resetDemoBtn: 'डेमो डेटा रीसेट करें',
  confirmResetBtn: 'रीसेट पक्का करें',
  cancelBtn: 'रद्द करें',
  yesBtn: 'हाँ',
  yesSub: 'पुष्टि करें और सेव करें',
  noBtn: 'नहीं',
  noSub: 'बदलाव करें',
  readAloudBtn: 'फिर से सुनें',
  whatToChange: 'क्या बदलना है?',
  discardEntry: 'हटा दें',
  backBtn: 'वापस',
  doneBtn: 'हो गया',
};

export function getUiStrings(lang: AppLanguage | undefined): UiStrings {
  if (lang === 'ta') return TA;
  if (lang === 'hi') return HI;
  return EN;
}
