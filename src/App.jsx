import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles, Send, Brain, Trophy, Sun, Moon, BookOpen,
  Layers, CheckCircle2, XCircle, Trash2, Zap, Award,
  HelpCircle, RefreshCw, Users, LogIn, LogOut,
  MessageSquare, Image as ImageIcon, Shield, UserCheck,
  Bell, BellRing, Video, ClipboardCheck, Edit3, Camera, Lock, Check,
  X, Mic, Volume2, Pin, BarChart2, Clock, Play, Pause, RotateCcw,
  FileCheck, AlertTriangle, Copy, Medal, Calendar, Reply, Plus,
  CheckSquare, FolderOpen, Target, ExternalLink, Calculator,
  Headphones, Swords, Shuffle, Eye, EyeOff, Bookmark, PenTool,
    GraduationCap, Scale, FileText, Language, ArrowRight
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import {
  getAuth, GoogleAuthProvider, signInWithPopup,
  signOut, onAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore, collection, addDoc, setDoc, updateDoc, deleteDoc,
  doc, query, onSnapshot, serverTimestamp, where, getDocs, getDoc, orderBy, arrayUnion, limit
} from 'firebase/firestore';
import { getMessaging, getToken, onMessage } from 'firebase/messaging';
import { AiStudioIcon, ClassroomIcon, QuizIcon, ToolsIcon, MyIdIcon } from './NavIcons';
import UserProfileModal from './UserProfileModal';

const HOST_EMAILS = [
  'shifasarker825@gmail.com',
  'shifasarker528@gmail.com'
];
const appId = 'edunexus-ai';
const firebaseConfig = {
  apiKey: "AIzaSyAXpE49b0F_yVMvSojIOJIqo4dIumYe_cU",
  authDomain: "edunexus-ai-48076.firebaseapp.com",
  projectId: "edunexus-ai-48076",
  storageBucket: "edunexus-ai-48076.firebasestorage.app",
  messagingSenderId: "228682156285",
  appId: "1:228682156285:web:e98d179b8b08a88f2d9694",
  measurementId: "G-T9XZFBJD26"
};
const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);
const db = getFirestore(firebaseApp);
const googleProvider = new GoogleAuthProvider();
let messaging = null;
try {
  messaging = getMessaging(firebaseApp);
} catch {}
const playNotificationTone = () => {
  try {
    // ১. মোবাইলে স্পষ্ট ডাবল ভাইব্রেশন
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([350, 120, 450]);
    }
    // ২. উচ্চ-ভলিউম ও স্পষ্ট "টিং-টং" ডাবল-চাইম বেল সাউন্ড
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    const playBell = (freq, startTime, duration) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.exponentialRampToValueAtTime(0.75, startTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + duration);
    };

    const now = ctx.currentTime;
    playBell(659.25, now, 0.45);        // প্রথম নোট (টিং)
    playBell(1046.50, now + 0.25, 0.8); // দ্বিতীয় নোট (টং)
    playBell(1567.98, now + 0.5, 0.7);  // নিশ্চিতকরণ ইকো
  } catch {}
};
const getVideoData = (url = '') => {
  // YouTube (সাধারণ ভিডিও, Shorts, Live, youtu.be)
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch && ytMatch[1]) {
    return {
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0&modestbranding=1`,
      thumbUrl: `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`,
    };
  }

  // Google Drive ভিডিও লিংক
  const driveMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveMatch && driveMatch[1]) {
    return {
      embedUrl: `https://drive.google.com/file/d/${driveMatch[1]}/preview`,
      thumbUrl: null,
    };
  }

  return { embedUrl: null, thumbUrl: null };
};



const triggerDeviceNotification = async (title, body) => {
  playNotificationTone();

  // অ্যাপের ভেতরে ওপরে বড় পপ-আপ ব্যানার দেখানোর ইভেন্ট
  try {
    window.dispatchEvent(new CustomEvent('edunexus-live-notice', { detail: { title, body } }));
  } catch {}

  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && reg.showNotification) {
        await reg.showNotification(title, {
          body,
          icon: '/logo.png',
          badge: '/logo.png',
          vibrate: [350, 120, 450],
          tag: 'lc-alert-' + Date.now(),
          renotify: true,
          requireInteraction: true
        });
        return;
      }
    }
    new Notification(title, { body, icon: '/logo.png' });
  } catch {}
};

const cleanAiOutput = (rawText) => {
  if (!rawText) return '';
  let text = rawText;
  const supMap = {
    '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
    '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
    '+': '⁺', '-': '⁻', 'n': 'ⁿ'
  };
  text = text.replace(/\^([0-9+\-n]+)/g, (_, exp) =>
    exp.split('').map(ch => supMap[ch] || ch).join('')
  );
  text = text
    .replace(/\$\$/g, '')
    .replace(/\$/g, '')
    .replace(/\\times/g, '×')
    .replace(/\\div/g, '÷')
    .replace(/\\pm/g, '±')
    .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1 / $2)')
    .replace(/^#{1,6}\s*/gm, '▸ ')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1');
  return text.trim();
};

const compressImageToBase64 = (file, maxWidth = 650, quality = 0.65) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const img = new Image();
        img.src = event.target.result;
        if (img.decode) {
          await img.decode();
        } else {
          await new Promise((res, rej) => {
            img.onload = res;
            img.onerror = rej;
          });
        }
        const canvas = document.createElement('canvas');
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
};
const cleanAIOutput = (text = '') => {
  return String(text).trim();
};
const callGeminiFast = async (prompt, systemInstruction = "", base64Image = null, isJson = false, onChunk = null) => {
    // ০-টোকেন কিওয়ার্ড ও স্মার্ট ফাজি রিপ্লাই (API কল করার আগেই চেক করবে)
  const hasImage = Array.isArray(base64Image) ? base64Image.length > 0 : Boolean(base64Image);
  if (!hasImage && !isJson && typeof prompt === 'string') {
    const lines = prompt.trim().split('\n').filter(Boolean);
    const lastLine = (lines[lines.length - 1] || prompt).toLowerCase();
    // 'বর্তমান ইনপুট:' ও যতিচিহ্ন বাদ দিয়ে পরিষ্কার টেক্সট বের করা
    const cleanText = lastLine
      .replace(/^(user|student|প্রশ্ন|শিক্ষার্থীর প্রশ্ন|বর্তমান ইনপুট)\s*[:\-]\s*/i, '')
      .replace(/[?!.,;:'"()।\-_]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const wordCount = cleanText ? cleanText.split(' ').length : 0;

    const rules = [
      {
        // শুভেচ্ছা (Hi / Hello / নিরপেক্ষ ভাষা)
        maxWords: 5,
        patterns: [
          /\b(hi+|hello+|hey+|hlw+|hlo|yo|good\s*(morning|afternoon|evening|night)|gm|gn)\b/,
          /(হাই|হ্যালো|হেলো|কেমন\s*(আছো|আছেন|আছ)|kemon\s*(acho|achen|aso|asen)|ki\s*khobor|কি\s*খবর)/
        ],
        reply: "হ্যালো! আমি Language Classroom (EduNexus AI)। আজকে কোন বিষয় বা অধ্যায় নিয়ে তোমাকে সাহায্য করতে পারি?"
      },
      {
        // নাম বা পরিচয় জানতে চাইলে (আপনি কে / Who are you / নাম কি)
        maxWords: 8,
        patterns: [
          /\b(your|ur)\s*(name|nam|identity|porichoy)\b/,
          /\bwho\s*(are|r)\s*(you|u)\b/,
          /\b(tell\s*me\s*about|introduce)\s*(yourself|urself|you)\b/,
          /\bwhat\s*(are|r)\s*(you|u)\b/,
          /\b(tumi|apni|tui|tomar|apnar|tor)\s*(ke|k|nam|name|porichoy)\b/,
          /\b(nam|name|porichoy)\s*ki\b/,
          /(তোমার|আপনার|তোর)\s*(নাম|পরিচয়)/,
          /(নাম|পরিচয়)\s*(কি|কী)/,
          /(তুমি|আপনি|তুই)\s*কে/
        ],
        reply: "আমার নাম Language Classroom AI (EduNexus AI)। আমি তোমার পড়াশোনা ও পরীক্ষার প্রস্তুতির স্মার্ট সহকারী।"
      },
      {
        // কে বানিয়েছে (Builder / Creator / Developer)
        maxWords: 10,
        patterns: [
          /\bwho\s*(made|created?|built|build|developed?|designed?|owns?|is\s*the\s*(owner|founder|builder|creator|dev|developer))\b/,
          /\b(tomake|tmake|app\s*ta|aita|eta|ei\s*app)\s*(ke|k)\s*(banai|baniy|toiri|create|make|build|develop)/,
          /\b(builder|creator|developer|founder|owner|maker)\b/,
          /(কে|কারা)\s*(বানিয়েছে|বানাইছে|বানালো|তৈরি\s*করেছে|বানাচ্ছে|তৈরি\s*করল)/,
          /(বানিয়েছে|তৈরি\s*করেছে|ডেভেলপার|মালিক|প্রতিষ্ঠাতা|বিল্ডার|ক্রিয়েটর)\s*(কে|কারা)/
        ],
        reply: "এই অ্যাপটি (Language Classroom / EduNexus AI) তৈরি করেছেন Tonmoy Sarker Udoy। শিক্ষার্থীদের পড়াশোনা, পরীক্ষা ও AI টিউটরিং আরও সহজ ও আধুনিক করার জন্য এটি তৈরি করা হয়েছে।"
      },
      {
        // অ্যাপ সম্পর্কে জানতে চাইলে
        maxWords: 9,
        patterns: [
          /\b(what|about)\s*(is|this|ei)\s*app\b/,
          /\b(ei|this)\s*app\s*(er\s*kaj|ki|ta\s*ki)\b/,
          /(এই\s*অ্যাপ|অ্যাপটি)\s*(কি|কী|সম্পর্কে|এর\s*কাজ)/
        ],
        reply: "এটি একটি স্মার্ট এডুকেশনাল প্ল্যাটফর্ম—এখানে লাইভ/রেকর্ডেড ক্লাস, অনলাইন পরীক্ষা, হোমওয়ার্ক সাবমিশন, লিডারবোর্ড এবং AI টিউটরের সাহায্য পাবে!"
      },
      {
        // ধন্যবাদ
        maxWords: 5,
        patterns: [
          /\b(thanks?|thank\s*(you|u)|tnx|thnx|ty|appreciate)\b/,
          /(ধন্যবাদ|থ্যাংক\s*ইউ|থ্যাংকস|অনেক\s*ধন্যবাদ)/
        ],
        reply: "স্বাগতম! পড়াশোনা নিয়ে আর কোনো প্রশ্ন থাকলে নির্দ্বিধায় জিজ্ঞেস করো।"
      },
      {
        // বিদায়
        maxWords: 5,
        patterns: [
          /\b(bye+|good\s*bye|tata|see\s*(you|u)|cya)\b/,
          /(বাই|আসি|বিদায়|পরে\s*কথা\s*হবে)/
        ],
        reply: "বিদায়! মন দিয়ে পড়াশোনা করো, আবার দেখা হবে।"
      }
    ];

    for (const rule of rules) {
      if (wordCount > rule.maxWords) continue;
      if (rule.patterns.some((regex) => regex.test(cleanText))) {
        if (onChunk) onChunk(rule.reply);
        return rule.reply;
      }
    }
  }


  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("API Key পাওয়া যায়নি। Vercel Environment Variables চেক করুন।");
  }

  const models = ["gemini-3.8-flash", "gemini-3.5-flash-lite"];
  const strictRules = isJson
    ? systemInstruction
  : `${systemInstruction} গুরুত্বপূর্ণ নিয়ম: তুমি কখনো নিজেকে সরাসরি Gemini বা Google বলবে না; তোমার পরিচয় "Language Classroom AI (EduNexus AI)" এবং তোমাকে তৈরি করেছেন Tonmoy Sarker Udoy। কোনো উত্তরে Markdown (**, ###) বা LaTeX ($, $$) চিহ্ন ব্যবহার করবে না। গণিতের সূত্র সাধারণ টেক্সট ও ইউনিকোড চিহ্নে (যেমন: a² - b², ×, ÷, √) লিখবে। বাংলা শব্দের বানান শতভাগ শুদ্ধ রাখবে।`;


  const parts = [{ text: prompt }];
  const imageList = Array.isArray(base64Image)
    ? base64Image
    : base64Image
    ? [base64Image]
    : [];

  imageList.forEach((imgStr) => {
    if (imgStr && imgStr.includes(',')) {
      const cleanBase64 = imgStr.split(',')[1];
      const mimeType = imgStr.split(';')[0].split(':')[1] || 'image/jpeg';
      parts.push({ inlineData: { mimeType, data: cleanBase64 } });
    }
  });

    let lastError = "";
  for (const model of models) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);
    try {
      const useStream = Boolean(onChunk) && !isJson;
      const endpoint = useStream ? 'streamGenerateContent?alt=sse&' : 'generateContent?';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:${endpoint}key=${apiKey}`;
      const payload = {
        contents: [{ role: "user", parts }],
        systemInstruction: { parts: [{ text: strictRules }] }
      };
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        lastError = errData?.error?.message || `Model ${model} unavailable`;
        continue;
      }

      // স্ট্রিমিং মোড (শব্দ বাই শব্দ সাথে সাথে স্ক্রিনে দেখাবে)
      if (useStream && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let fullRaw = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const jsonStr = line.replace('data: ', '').trim();
              if (!jsonStr || jsonStr === '[DONE]') continue;
              try {
                const parsed = JSON.parse(jsonStr);
                const partText = parsed?.candidates?.[0]?.content?.parts?.[0]?.text || '';
                if (partText) {
                  fullRaw += partText;
                  onChunk(cleanAIOutput(fullRaw));
                }
              } catch (e) {}
            }
          }
        }

        if (fullRaw) return cleanAIOutput(fullRaw);
        lastError = `Model ${model} empty stream`;
        continue;
      }

      // সাধারণ মোড (Quiz / Flashcard / JSON-এর জন্য আগের মতোই থাকবে)
      const data = await response.json();
      if (data?.candidates?.[0]?.content?.parts?.[0]?.text) {
        const raw = data.candidates[0].content.parts[0].text;
        return isJson ? raw : cleanAIOutput(raw);
      }
      lastError = data?.error?.message || `Model ${model} unavailable`;
    } catch (err) {
      clearTimeout(timeoutId);
      lastError = err.name === 'AbortError' ? 'সার্ভার রেসপন্স করতে দেরি করেছে' : err.message;
    }
  }
  throw new Error(`AI সংযোগ ব্যর্থ: ${lastError}`);
};
export default function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [activeTab, setActiveTab] = useState('tutor');
  const [toastMsg, setToastMsg] = useState('');
  const [previewImage, setPreviewImage] = useState(null);
    const [seenListModal, setSeenListModal] = useState(null);

  const handleUniversalDelete = async (collectionName, item) => {
    if (!user) return;
    const isChat = collectionName === 'group_messages';
      const targetRole = item.senderRole || 'student';

    const canDelete = isChat
      ? (currentRole === 'host' || item.uid === user.uid || (currentRole === 'teacher' && targetRole === 'student'))
      : (currentRole === 'host' || currentRole === 'teacher');

    if (!canDelete) {
      showToast("❌ এটি মুছে ফেলার অনুমতি নেই।");
      return;
    }
    try {
            await deleteDoc(doc(db, collectionName, item.id));
      showToast("🗑️ সফলভাবে মুছে ফেলা হয়েছে!");
    } catch {
      showToast("মুছতে সমস্যা হয়েছে, আবার চেষ্টা করুন।");
    }
  };
  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3500);
  };
  
    const handleExportPrintPdf = (title, content) => {
    const safeTitle = title || 'স্টাডি নোট';
    const todayStr = new Date().toLocaleDateString('bn-BD');

    const formatContentToHtml = (text) => {
      const lines = String(text || '').split('\n');
      let html = '';
      let inList = false;

      const closeList = () => {
        if (inList) {
          html += '</ul>';
          inList = false;
        }
      };
      lines.forEach((rawLine) => {
        const line = rawLine.trim();
        if (!line) {
          closeList();
          return;
        }

        if (/^([০-৯0-9]+\.)\s+.*:$/.test(line) || /^([০-৯0-9]+\.)\s+.{3,45}$/.test(line)) {
          closeList();
          html += `<h3 class="section-heading">${line}</h3>`;
          return;
        }

        if (/^[-•*]\s+/.test(line)) {
          if (!inList) {
            html += '<ul class="bullet-list">';
            inList = true;
          }
          const itemText = line.replace(/^[-•*]\s+/, '');
          html += `<li>${itemText}</li>`;
          return;
        }

        closeList();
        html += `<p class="body-text">${line}</p>`;
      });

      closeList();
      return html;
    };

    const formattedHtml = formatContentToHtml(content);

    const oldFrame = document.getElementById('edunexus-print-frame');
    if (oldFrame) oldFrame.remove();

    const iframe = document.createElement('iframe');
    iframe.id = 'edunexus-print-frame';
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html lang="bn">
      <head>
        <meta charset="UTF-8" />
        <title>${safeTitle} - EduNexus AI</title>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            font-family: 'Noto Sans Bengali', 'Hind Siliguri', system-ui, sans-serif;
            background: #ffffff;
            color: #1e293b;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .sheet {
            width: 100%;
            background: #ffffff;
            border: 1px solid #cbd5e1;
            border-radius: 10px;
            overflow: hidden;
          }
          .header {
            background: linear-gradient(135deg, #0f1e3d 0%, #1d2088 100%);
            color: #ffffff;
            padding: 16px 24px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 4px solid #d4af37;
          }
          .badge {
            display: inline-block;
            background: rgba(255, 255, 255, 0.16);
            color: #fef08a;
            font-size: 9.5px;
            font-weight: bold;
            text-transform: uppercase;
            padding: 2px 8px;
            border-radius: 99px;
            margin-bottom: 4px;
          }
          .title { font-size: 19px; font-weight: bold; }
          .meta { text-align: right; font-size: 11px; color: #cbd5e1; }
          .meta strong { color: #ffffff; display: block; font-size: 12px; }
          .content { padding: 18px 24px 14px; }
          .body-text { font-size: 12px; line-height: 1.6; color: #334155; margin-bottom: 7px; }
          .section-heading {
            font-size: 13px;
            font-weight: bold;
            color: #0f1e3d;
            background: #f8fafc;
            border-left: 3.5px solid #1d2088;
            padding: 4px 10px;
            margin: 10px 0 5px;
            border-radius: 0 6px 6px 0;
          }
          .bullet-list {
            list-style: none;
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 4px 14px;
            margin: 5px 0 8px;
            padding: 8px 12px;
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 6px;
          }
          .bullet-list li {
            font-size: 11px;
            color: #1e293b;
            position: relative;
            padding-left: 12px;
            line-height: 1.45;
          }
          .bullet-list li::before {
            content: "▪";
            color: #1d2088;
            position: absolute;
            left: 0;
            font-weight: bold;
          }
          .footer {
            border-top: 1px dashed #cbd5e1;
            padding: 8px 24px;
            display: flex;
            justify-content: space-between;
            font-size: 10px;
            color: #64748b;
            background: #fcfdff;
          }
          @page { size: A4 portrait; margin: 8mm; }
        </style>
      </head>
      <body>
        <div class="sheet">
          <div class="header">
            <div>
              <span class="badge">Smart Study Sheet</span>
              <h1 class="title">${safeTitle}</h1>
            </div>
            <div class="meta">
              <strong>EduNexus AI</strong>
              তারিখ: ${todayStr}
            </div>
          </div>
          <div class="content">${formattedHtml}</div>
          <div class="footer">
            <span>Powered by <strong>EduNexus AI</strong></span>
            <span>Smart Academic Note • A4 Print Ready</span>
          </div>
        </div>
      </body>
      </html>
    `);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    }, 350);
  };

  const [user, setUser] = useState(null);
    const [showAuthForm, setShowAuthForm] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [authLoading, setAuthLoading] = useState(true);
  const [notifPermission, setNotifPermission] = useState(
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );
  const [unreadNoticeCount, setUnreadNoticeCount] = useState(0);
  const lastSeenNoticeTimeRef = useRef(Date.now());

  const [xp, setXp] = useState(() => Number(localStorage.getItem('edunexus_xp')) || 150);
  const [timerSeconds, setTimerSeconds] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  // AI Tutor & Specialized AI Modes
const [isTutorModeOpen, setIsTutorModeOpen] = useState(false);
const [tutorMode, setTutorMode] = useState('Friendly Tutor');
const tutorModeOptions = [
  { value: 'Friendly Tutor', label: 'Friendly Tutor', icon: '✨' },
  { value: 'Answer Sheet Evaluator', label: 'Answer Sheet Evaluator', icon: '📝' },
  { value: 'Book Page Summary & Translate', label: 'Book Page Summary & Translate', icon: '📖' },
  { value: 'Spoken English Partner', label: 'Spoken English Partner', icon: '🗣️' },
  { value: 'Teach the AI', label: 'Teach the AI (উল্টো টিউটর)', icon: '🧠' },
  { value: 'AI Debate Arena', label: 'AI Debate Arena', icon: '⚔️' },
  { value: 'Step-by-Step Math', label: 'Step-by-Step Math', icon: '📐' },
];
  const defaultWelcomeMsg = [
    {
      id: 1,
      sender: 'ai',
      text: 'স্বাগতম! আমি Language Classroom AI। এখন থেকে খাতার উত্তর মূল্যায়ন (Answer Sheet Evaluator), বইয়ের পাতার অনুবাদ/সারাংশ, Spoken English, Teach the AI এবং AI ডিবেট—সবই এখানে পাবে!',
      time: 'Now'
    }
  ];
  const [messages, setMessages] = useState(() => {
    const saved = localStorage.getItem('edunexus_chat_history');
    return saved ? JSON.parse(saved) : defaultWelcomeMsg;
  });
  const [inputMsg, setInputMsg] = useState('');
  const [tutorImages, setTutorImages] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const chatEndRef = useRef(null);

  // Saved Answers Vault
  const [savedAnswers, setSavedAnswers] = useState(() => {
    const saved = localStorage.getItem('edunexus_saved_answers');
    return saved ? JSON.parse(saved) : [];
  });
  // === Language Classroom সিকিউর পোর্টাল সিস্টেম ===
  const [lcUser, setLcUser] = useState(() => {
    const saved = localStorage.getItem('edunexus_lc_secure_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [showLcPortalModal, setShowLcPortalModal] = useState(false);
  const [lcModalMode, setLcModalMode] = useState('login'); // 'login' | 'apply'
  const [lcInputId, setLcInputId] = useState('');
  const [lcInputPass, setLcInputPass] = useState('');
  const [lcApplyName, setLcApplyName] = useState('');
  const [lcApplyPhone, setLcApplyPhone] = useState('');
  const [lcApplyRole, setLcApplyRole] = useState('Student');
  const [lcLoading, setLcLoading] = useState(false);
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [lcAllMembers, setLcAllMembers] = useState([]);
  const [lcSearchQuery, setLcSearchQuery] = useState('');
  const [lcRoleFilter, setLcRoleFilter] = useState('all'); // 'all' | 'pending' | 'Student' | 'Teacher'
  const [editingLcMember, setEditingLcMember] = useState(null);
  const [groupToDelete, setGroupToDelete] = useState(null);
const [deleteGroupConfirmCode, setDeleteGroupConfirmCode] = useState('');
const [isDeletingGroup, setIsDeletingGroup] = useState(false);
  // === স্কুল ম্যানেজমেন্ট ও সিলেকশন স্টেট (কেবল Host এবং Teacher-এর জন্য) ===
  const canManageSchools =
    userProfile?.role === 'host' ||
    userProfile?.role === 'teacher' ||
    (user?.email && HOST_EMAILS.includes(user.email));

  const [schoolsList, setSchoolsList] = useState(() => {
    try {
      const saved = localStorage.getItem('lc_schools_list');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [showAddSchoolModal, setShowAddSchoolModal] = useState(false);
  const [newSchoolName, setNewSchoolName] = useState('');
  const [newSchoolAddress, setNewSchoolAddress] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem('lc_schools_list', JSON.stringify(schoolsList));
    } catch {}
  }, [schoolsList]);

  const handleAddAndSelectSchool = (e) => {
    e.preventDefault();
    if (!canManageSchools) return;

    const trimmedName = newSchoolName.trim();
    if (!trimmedName) return;

    const existing = schoolsList.find(
      (s) => s.name.toLowerCase() === trimmedName.toLowerCase()
    );
    const targetSchoolName = existing ? existing.name : trimmedName;

    if (!existing) {
      const createdSchool = {
        id: 'school_' + Date.now(),
        name: trimmedName,
        address: newSchoolAddress.trim() || 'Bangladesh'
      };
      setSchoolsList((prev) => [createdSchool, ...prev]);
    }
   // এডিট হতে থাকা স্টুডেন্টের তথ্যে স্কুলের নাম সিলেক্ট করে দেওয়া
  setEditingLcMember((prev) => (prev ? { ...prev, schoolName: targetSchoolName } : prev));

  setNewSchoolName('');
  setNewSchoolAddress('');
  setShowAddSchoolModal(false);
};

const handleConfirmDeleteGroup = async () => {
  if (!groupToDelete) return;

  // নিরাপত্তা: কমন গ্রুপ যেন কোনোভাবেই ডিলিট না হয়
  if (
    groupToDelete.id === 'global' ||
    groupToDelete.id === '' ||
    groupToDelete.name?.includes('কমন স্টুডেন্ট কমিউনিটি')
  ) {
    showToast('⚠️ কমন স্টুডেন্ট কমিউনিটি গ্রুপটি ডিলিট করা যাবে না!');
    setGroupToDelete(null);
    return;
  }

  const expectedCode = (groupToDelete.inviteCode || groupToDelete.code || '').trim().toUpperCase();
  const typedCode = deleteGroupConfirmCode.trim().toUpperCase();

  if (expectedCode && typedCode !== expectedCode) {
    showToast('❌ গ্রুপ কোড মেলেনি! সঠিক কোড টাইপ করুন।');
    return;
  }

  setIsDeletingGroup(true);
  try {
  await deleteDoc(doc(db, 'study_groups', groupToDelete.id));
    if (selectedGroupId === groupToDelete.id) {
      setSelectedGroupId('global');
    }
    showToast(`🗑️ "${groupToDelete.name}" গ্রুপটি স্থায়ীভাবে ডিলিট হয়েছে!`);
    setGroupToDelete(null);
    setDeleteGroupConfirmCode('');
  } catch (err) {
    showToast('❌ ডিলিট এরর: ' + err.message);
  } finally {
    setIsDeletingGroup(false);
  }
};
  // অটোমেটিক পরবর্তী রোল নম্বর জেনারেট করার ফাংশন (যেমন: LC-01, LC-02 বা LC-T01)
  const generateNextLcRoll = (role) => {
    const prefix = role === 'Teacher' ? 'LC-T' : 'LC-';
    const existingNums = lcAllMembers
      .filter((item) => item.roll && item.roll.startsWith(prefix))
      .map((item) => parseInt(item.roll.replace(prefix, ''), 10))
      .filter((n) => !isNaN(n));
    const nextNum = existingNums.length > 0 ? Math.max(...existingNums) + 1 : 1;
    return `${prefix}${String(nextNum).padStart(2, '0')}`;
  };
    const [isEmailApproved, setIsEmailApproved] = useState(() => {
    try {
      const savedEmail = localStorage.getItem('lc_approved_email') || '';
      return Boolean(savedEmail);
    } catch {
      return false;
    }
  });
  const [approvalChecking, setApprovalChecking] = useState(true);

  useEffect(() => {
    const email = (user?.email || '').trim().toLowerCase();
    const canManageLc =
      userProfile?.role === 'host' ||
      userProfile?.role === 'teacher' ||
      (email && HOST_EMAILS.includes(email));

    if (!email) {
      setIsEmailApproved(false);
      setApprovalChecking(false);
      return;
    }

    // ১. শিক্ষক বা হোস্ট হলে সাথে সাথে আনলক
    if (canManageLc) {
      setIsEmailApproved(true);
      setApprovalChecking(false);
      try {
        localStorage.setItem('lc_approved_email', email);
      } catch {}
    }

    // ২. আগে এই ইমেইলটি অ্যাপ্রুভ হয়ে localStorage-এ সেভ থাকলে সাথে সাথে আনলক রাখবে
    let alreadyCached = false;
    try {
      alreadyCached = localStorage.getItem('lc_approved_email') === email;
      if (alreadyCached) setIsEmailApproved(true);
    } catch {}

    const colRef = collection(db, 'artifacts', appId, 'public', 'data', 'lc_portal_users');

    // ৩. Firebase থেকে রিয়েল-টাইমে চেক (শুধু appliedByEmail ও approved স্ট্যাটাস)
    const qApproved = query(
      colRef,
      where('appliedByEmail', '==', email),
      where('status', '==', 'approved')
    );

    const unsubApproved = onSnapshot(
      qApproved,
      (snap) => {
        if (canManageLc || !snap.empty) {
          setIsEmailApproved(true);
          try {
            localStorage.setItem('lc_approved_email', email);
          } catch {}
        } else if (!alreadyCached) {
          // যদি আগে কখনো অ্যাপ্রুভ না হয়ে থাকে, তবেই কেবল false হবে
          setIsEmailApproved(false);
        }
        setApprovalChecking(false);
      },
      () => {
        // নেটওয়ার্ক বা অন্য কোনো এরর হলে আগে থেকে অ্যাপ্রুভড ইউজারকে লক করবে না
        setApprovalChecking(false);
      }
    );

    // ৪. শিক্ষক বা হোস্ট হলে সবার তালিকা লোড করা
    let unsubLc = () => {};
    if (canManageLc) {
      const qLc = query(colRef, orderBy('createdAt', 'desc'));
      unsubLc = onSnapshot(qLc, (snap) => {
        setLcAllMembers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      });
    }

    return () => {
      unsubApproved();
      unsubLc();
    };
  }, [user, userProfile]);


  // ১. নম্বর দিয়ে নতুন আবেদন (Apply)
    const handleLcApply = async (e) => {
    e.preventDefault();
    if (!lcApplyName.trim() || !lcApplyPhone.trim()) return;
    const applicantEmail = (user?.email || '').trim().toLowerCase();
    if (!applicantEmail) {
      showToast('⚠️ আবেদন করার জন্য আগে Google অ্যাকাউন্ট দিয়ে সাইন-ইন করুন।');
      return;
    }
    setLcLoading(true);
    try {
      const colRef = collection(db, 'artifacts', appId, 'public', 'data', 'lc_portal_users');
      const qEmail = query(colRef, where('appliedByEmail', '==', applicantEmail));
      const emailSnap = await getDocs(qEmail);
      if (emailSnap.size >= 3) {
        showToast('⚠️ একটি Google অ্যাকাউন্ট থেকে সর্বোচ্চ ৩টি নম্বর দিয়ে আবেদন করা যায়!');
        setLcLoading(false);
        return;
      }
      const qCheck = query(colRef, where('phone', '==', lcApplyPhone.trim()));
      const existSnap = await getDocs(qCheck);
      if (!existSnap.empty) {
        showToast('⚠️ এই মোবাইল নম্বর দিয়ে ইতিমধ্যে আবেদন করা হয়েছে!');
        setLcLoading(false);
        return;
      }
      await addDoc(colRef, {
        name: lcApplyName.trim(),
        phone: lcApplyPhone.trim(),
        role: lcApplyRole,
        appliedByEmail: applicantEmail,
        status: 'pending',
        roll: '',
        password: '',
        batch: 'Pending',
        feeStatus: 'Pending',
        lastPaidMonth: '',
        attendance: '0%',
        resultGrade: 'N/A',
        officialNote: '',
        createdAt: serverTimestamp()
      });
      setLcApplyName('');
      setLcApplyPhone('');
      setShowLcPortalModal(false);
      showToast('✅ আবেদন জমা হয়েছে! Host বা Teacher অনুমোদন দিলে লগইন করতে পারবেন।');
    } catch {
      showToast('❌ আবেদন জমা দিতে সমস্যা হয়েছে।');
    }
    setLcLoading(false);
  };
  // ২. রোল বা নম্বর এবং পাসওয়ার্ড দিয়ে লগইন
  const handleLcSecureLogin = async (e) => {
    e.preventDefault();
    if (!lcInputId.trim() || !lcInputPass.trim()) return;
    setLcLoading(true);
    try {
      const colRef = collection(db, 'artifacts', appId, 'public', 'data', 'lc_portal_users');
      const qPhone = query(colRef, where('phone', '==', lcInputId.trim()), where('status', '==', 'approved'));
      const qRoll = query(colRef, where('roll', '==', lcInputId.trim()), where('status', '==', 'approved'));
      const [snapPhone, snapRoll] = await Promise.all([getDocs(qPhone), getDocs(qRoll)]);
      const foundDoc = !snapPhone.empty ? snapPhone.docs[0] : (!snapRoll.empty ? snapRoll.docs[0] : null);

      if (!foundDoc) {
        showToast("❌ নম্বর/রোল পাওয়া যায়নি অথবা এখনো অনুমোদন হয়নি!");
      } else {
        const data = { id: foundDoc.id, ...foundDoc.data() };
                  const cleanPhone = String(data.phone || '').replace(/\D/g, '');
          const fallbackPass = cleanPhone.slice(-4);
          const savedPass = String(data.password || '').trim() || fallbackPass;
          const inputPass = String(lcInputPass || '').trim();
          if (inputPass.toLowerCase() !== savedPass.toLowerCase()) {
            showToast("❌ পাসওয়ার্ড ভুল হয়েছে!");
        } else {
          const safeUser = { ...data, password: '***' };
          setLcUser(safeUser);
          localStorage.setItem('edunexus_lc_secure_user', JSON.stringify(safeUser));
          setShowLcPortalModal(false);
          setLcInputId('');
          setLcInputPass('');
          showToast(`🎉 স্বাগতম, ${data.name}! পোর্টাল আনলক হয়েছে।`);
        }
      }
    } catch {
      showToast("লগইন ত্রুটি হয়েছে।");
    }
    setLcLoading(false);
  };

  // ৩. নিজের পাসওয়ার্ড পরিবর্তন
  const handleChangeOwnLcPassword = async (e) => {
    e.preventDefault();
    if (!lcUser || !oldPass.trim() || newPass.trim().length < 4) {
      showToast("নতুন পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে!");
      return;
    }
    try {
      const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'lc_portal_users', lcUser.id);
      const snap = await getDoc(docRef);
      if (!snap.exists() || snap.data().password !== oldPass.trim()) {
        showToast("❌ বর্তমান পাসওয়ার্ড সঠিক নয়!");
        return;
      }
      await updateDoc(docRef, { password: newPass.trim() });
      setOldPass('');
      setNewPass('');
      showToast("🔒 আপনার পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে!");
    } catch {
      showToast("পাসওয়ার্ড পরিবর্তন করা যায়নি।");
    }
  };

  // Classroom & Group States
  const [groups, setGroups] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState('global');
  const [groupSubTab, setGroupSubTab] = useState('chat');
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupSubject, setNewGroupSubject] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');

  const [groupMsgs, setGroupMsgs] = useState([]);
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [typingUsers, setTypingUsers] = useState([]);
  const [activeUsers, setActiveUsers] = useState([]);
  const [showActiveList, setShowActiveList] = useState(false);
  const [reactionPickerMsgId, setReactionPickerMsgId] = useState(null);
  const REACTION_EMOJIS = ['👍', '❤️', '😂', '💡', '✅'];
  const longPressTimerRef = useRef(null);
  const isLongPressRef = useRef(false);

  // মেসেজে ইমোজি রিঅ্যাকশন দেওয়া/সরানো
  const handleToggleReaction = async (msg, emoji) => {
    const myId = lcUser?.id || user?.uid;
    if (!db || !myId || !msg?.id) return;

    const currentReactions =
      msg.reactions && typeof msg.reactions === 'object' ? { ...msg.reactions } : {};
    const usersList = Array.isArray(currentReactions[emoji]) ? [...currentReactions[emoji]] : [];

    if (usersList.includes(myId)) {
      currentReactions[emoji] = usersList.filter((id) => id !== myId);
      if (currentReactions[emoji].length === 0) delete currentReactions[emoji];
    } else {
      currentReactions[emoji] = [...usersList, myId];
    }

    setReactionPickerMsgId(null);

    try {
      const ref = doc(db, 'group_messages', msg.id);
      await updateDoc(ref, { reactions: currentReactions });
    } catch (err) {
      console.error('Reaction error:', err);
    }
  };

  // ১. লাইভ "Typing..." ও Active ইউজারদের তালিকা শোনা
  useEffect(() => {
    if (!db || !selectedGroupId) return;
    const roomKey = String(selectedGroupId);
    const ref = doc(db, 'lc_live_status', roomKey);

    const unsub = onSnapshot(ref, (snap) => {
      if (!snap.exists()) {
        setTypingUsers([]);
        setActiveUsers([]);
        return;
      }
      const data = snap.data();
      const now = Date.now();
      const myName = (lcUser?.name || user?.displayName || '').trim().toLowerCase();

      // যারা গত ৬ সেকেন্ডের মধ্যে টাইপ করেছে
      const typingMap = data.typing || {};
      const tList = Object.values(typingMap).filter(
        (u) => u && u.name && now - u.ts < 6000 && u.name.trim().toLowerCase() !== myName
      );
      setTypingUsers(tList);

      // যারা গত ২ মিনিটের মধ্যে অ্যাক্টিভ ছিল
      const activeMap = data.active || {};
      const aList = Object.values(activeMap).filter((u) => u && u.name && now - u.ts < 120000);
      setActiveUsers(aList);
    });

    return () => unsub();
  }, [db, selectedGroupId, lcUser, user]);

  // ২. চ্যাটবক্সে থাকলে প্রতি ৩০ সেকেন্ডে Active সিগন্যাল পাঠানো
  useEffect(() => {
    if (!db || !selectedGroupId) return;
    const myId = lcUser?.uid || user?.uid;
    const myName = (lcUser?.name || user?.displayName || '').trim();
    if (!myId || !myName) return;

    const pingActive = () => {
      const ref = doc(db, 'lc_live_status', String(selectedGroupId));
      setDoc(ref, { active: { [myId]: { name: myName, ts: Date.now() } } }, { merge: true }).catch(
        () => {}
      );
    };

    pingActive();
    const timer = setInterval(pingActive, 30000);
    return () => clearInterval(timer);
  }, [db, selectedGroupId, lcUser, user]);

  // ৩. টাইপ করার সময় কল করার ফাংশন
  const handlePingTyping = () => {
    if (!db || !selectedGroupId) return;
    const myId = lcUser?.uid || user?.uid;
    const myName = (lcUser?.name || user?.displayName || '').trim();
    if (!myId || !myName) return;

    const ref = doc(db, 'lc_live_status', String(selectedGroupId));
    setDoc(ref, { typing: { [myId]: { name: myName, ts: Date.now() } } }, { merge: true }).catch(
      () => {}
    );
  };

  const [commInput, setCommInput] = useState('');
  const [commImages, setCommImages] = useState([]);
  const [replyToMsg, setReplyToMsg] = useState(null);
  const [isAnonymousMsg, setIsAnonymousMsg] = useState(false); // Anonymous Doubt Box
  const [sendingComm, setSendingComm] = useState(false);
  const [pickedStudent, setPickedStudent] = useState(null); // Random Student Picker
  const commEndRef = useRef(null);

  const [notices, setNotices] = useState([]);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [polls, setPolls] = useState([]);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOpt1, setPollOpt1] = useState('');
  const [pollOpt2, setPollOpt2] = useState('');

  const [routines, setRoutines] = useState([]);
  const [routineForm, setRoutineForm] = useState({ day: 'শনিবার', time: '', subject: '', liveLink: '' });
  const [resources, setResources] = useState([]);
  const [resForm, setResForm] = useState({ title: '', subject: '', url: '' });
  const [homeworks, setHomeworks] = useState([]);
  const [hwTitle, setHwTitle] = useState('');
  const [hwDue, setHwDue] = useState('');
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [attDate, setAttDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [attMap, setAttMap] = useState({});
  const [classExams, setClassExams] = useState([]);
  const [editingExamId, setEditingExamId] = useState(null);
  const [examForm, setExamForm] = useState({ title: '', date: '', syllabus: '', resultsText: '' });
  const [recordedClasses, setRecordedClasses] = useState([]);
  const [classForm, setClassForm] = useState({ title: '', videoUrl: '', notes: '' });

  const [editName, setEditName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editPhoto, setEditPhoto] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
    // === সিলেক্টেড স্টুডেন্টের বিস্তারিত উপস্থিতি দেখার স্টেট ===
  const [selectedAttStudent, setSelectedAttStudent] = useState(null);

  // === App Bug রিপোর্ট সিস্টেম ===
  const [bugText, setBugText] = useState('');
  const [bugImage, setBugImage] = useState('');
  const [bugReports, setBugReports] = useState([]);
  const [sendingBug, setSendingBug] = useState(false);


   

  const handleBugImageSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageToBase64(file, 600, 0.6);
    setBugImage(compressed);
    e.target.value = '';
  };

  const handleSendBugReport = async (e) => {
    e.preventDefault();
    if (!bugText.trim() && !bugImage) return;
    setSendingBug(true);
    try {
      await addDoc(collection(db, 'app_bug_reports'), {
        senderName: lcUser?.name || userProfile?.displayName || user?.displayName || 'Anonymous User',
        senderRole: lcUser?.role || currentRole || 'User',
        senderPhone: lcUser?.phone || user?.email || '',
        message: bugText.trim(),
        image: bugImage,
        clientTime: Date.now(),
        dateStr: new Date().toLocaleString('bn-BD')
      });
      setBugText('');
      setBugImage('');
      showToast('🐞 আপনার Bug রিপোর্ট সফলভাবে Host-এর কাছে পাঠানো হয়েছে!');
    } catch {
      showToast('❌ রিপোর্ট পাঠানো যায়নি, আবার চেষ্টা করুন।');
    } finally {
      setSendingBug(false);
    }
  };
  // Quiz, 1v1 Battle & Anti-Cheating Exam Mode
  const [examTopic, setExamTopic] = useState('');
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [quizScore, setQuizScore] = useState(0);
  const [rivalScore, setRivalScore] = useState(0);
  const [battleMode, setBattleMode] = useState(false);
  const [antiCheatMode, setAntiCheatMode] = useState(false);
  const [cheatWarnings, setCheatWarnings] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [loadingQuiz, setLoadingQuiz] = useState(false);

  // Flashcards, Audio Podcast, Mind-Map, Mnemonics, Lecture-to-Notes, Suggestion, Assignment
  const [flashTopic, setFlashTopic] = useState('');
  const [flashcards, setFlashcards] = useState(() => {
    const saved = localStorage.getItem('edunexus_flashcards');
    return saved ? JSON.parse(saved) : [
      { front: 'নিউটনের দ্বিতীয় গতিসূত্র কী?', back: 'কোনো বস্তুর ভরবেগের পরিবর্তনের হার প্রযুক্ত বলের সমানুপাতিক (F = ma)।' },
      { front: 'সালোকসংশ্লেষের প্রধান উপাদান কী কী?', back: 'সূর্যালোক, ক্লোরোফিল, কার্বন ডাই-অক্সাইড (CO₂) এবং জল (H₂O)।' }
    ];
  });
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [loadingFlash, setLoadingFlash] = useState(false);

  const [noteTopic, setNoteTopic] = useState('');
  const [noteType, setNoteType] = useState('short_note');
  const [generatedNote, setGeneratedNote] = useState('');
  const [loadingNote, setLoadingNote] = useState(false);

  // Scientific Calculator & Smart Whiteboard
  const [calcInput, setCalcInput] = useState('');
  const [calcResult, setCalcResult] = useState('0');
  const [showWhiteboard, setShowWhiteboard] = useState(false);
  const canvasRef = useRef(null);
  const isDrawingRef = useRef(false);

  // Syllabus Progress & Spaced Revision Reminder
  const [syllabusItems, setSyllabusItems] = useState(() => {
    const saved = localStorage.getItem('edunexus_syllabus');
    return saved ? JSON.parse(saved) : [
      { id: 1, title: 'অধ্যায় ১: মৌলিক ধারণা ও সূত্রাবলি', done: true, nextRevision: '৩ দিন পর' },
      { id: 2, title: 'অধ্যায় ২: গাণিতিক সমস্যা ও সমাধান', done: false, nextRevision: 'আগামীকাল' }
    ];
  });
  const [syllabusInput, setSyllabusInput] = useState('');

  const [mistakes, setMistakes] = useState(() => {
    const saved = localStorage.getItem('edunexus_mistakes');
    return saved ? JSON.parse(saved) : [];
  });
  const [explainingMistakeId, setExplainingMistakeId] = useState(null);

  const [todos, setTodos] = useState(() => {
    const saved = localStorage.getItem('edunexus_todos');
    return saved ? JSON.parse(saved) : [{ id: 1, text: 'আজকের ক্লাস নোট রিভিশন করা', done: false }];
  });
  const [todoInput, setTodoInput] = useState('');

  const [targetExam, setTargetExam] = useState(() => {
    const saved = localStorage.getItem('edunexus_target_exam');
    return saved ? JSON.parse(saved) : { name: 'বোর্ড পরীক্ষা', date: '2027-11-27' };
  });
  const [studyPlan, setStudyPlan] = useState('');
  const [loadingPlan, setLoadingPlan] = useState(false);

  const isHost = user && HOST_EMAILS.includes(user.email?.toLowerCase());
  const currentRole = isHost ? 'host' : (userProfile?.role || 'student');
  const isTeacherOrHost = currentRole === 'host' || currentRole === 'teacher';
  useEffect(() => {
    if (!isHost) return;
    return onSnapshot(collection(db, 'app_bug_reports'), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.clientTime || 0) - (a.clientTime || 0));
      setBugReports(list);
    });
  }, [isHost]);
    const [attBatchFilter, setAttBatchFilter] = useState('ALL');
  const [fullscreenImage, setFullscreenImage] = useState(null);
  const [selectedReceiptData, setSelectedReceiptData] = useState(null);
const [showResultModal, setShowResultModal] = useState(false);
const [examTitle, setExamTitle] = useState('মডেল টেস্ট - ০১');
const [examFullMarks, setExamFullMarks] = useState(100);
const [examMarks, setExamMarks] = useState({});
const [examGrades, setExamGrades] = useState({});
const [examRemarks, setExamRemarks] = useState({});
const [selectedMarksheet, setSelectedMarksheet] = useState(null);
const [publishedResults, setPublishedResults] = useState([]);
const [publishingResult, setPublishingResult] = useState(false);

useEffect(() => {
  const q = collection(db, 'exam_results');
  return onSnapshot(q, (snap) => {
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    list.sort((a, b) => (b.clientTime || 0) - (a.clientTime || 0));
    setPublishedResults(list);
  });
}, []);

const handlePublishStudentResult = async (st, rank) => {
  try {
    setPublishingResult(true);
    const safeExam = (examTitle || 'Exam').replace(/[^a-zA-Z0-9\u0980-\u09FF_-]/g, '_');
    const docId = `${safeExam}_${st.sid}`;
    await setDoc(doc(db, 'exam_results', docId), {
      studentId: st.sid,
      studentName: st.name || '',
      phone: st.phone || '',
      roll: st.roll || '',
      batch: st.batch || '',
      examTitle: examTitle || 'পরীক্ষা',
      fullMarks: Number(examFullMarks) || 100,
      obtained: st.obtained !== null && !isNaN(st.obtained) ? st.obtained : null,
      rank,
      customResult: st.customResult || '',
      remark: st.remark || '',
      date: new Date().toLocaleDateString('bn-BD'),
      clientTime: Date.now()
    });
    showToast(`✅ ${st.name}-এর রেজাল্ট অ্যাপে পাবলিশ হয়েছে!`);
  } catch (err) {
    showToast('রেজাল্ট সেভ করা যায়নি!');
  } finally {
    setPublishingResult(false);
  }
};
  const syncAutoAttendancePercentage = async (allRecords, studentsList) => {
    for (const st of studentsList) {
      const stRecords = allRecords.filter((rec) =>
        (rec.records || []).some((r) => r.uid === st.id || (st.phone && r.phone === st.phone))
      );
      if (stRecords.length === 0) continue;
      const presentDays = stRecords.filter((rec) => {
        const found = (rec.records || []).find((r) => r.uid === st.id || (st.phone && r.phone === st.phone));
        return found && found.status === 'উপস্থিত';
      }).length;
      const pct = Math.round((presentDays / stRecords.length) * 100);
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'lc_portal_users', st.id), {
        attendance: `${pct}%`
      });
    }
  };
  const handleEnableNotifications = async () => {
    if (!('Notification' in window)) {
      showToast("এই ব্রাউজারে নোটিফিকেশন সমর্থিত নয়।");
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
    if (perm === 'granted') {
      try {
        if (messaging && import.meta.env.VITE_FIREBASE_VAPID_KEY) {
          const swReg = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
          const token = await getToken(messaging, {
            vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
            serviceWorkerRegistration: swReg
          });
          if (token && user) {
            await updateDoc(doc(db, 'users', user.uid), { fcmToken: token });
          }
        }
      } catch {}
     triggerDeviceNotification('Language Classroom নোটিফিকেশন চালু!', 'এখন থেকে লক স্ক্রিন ও হোম স্ক্রিনে নতুন নোটিশ আসবে।');
  
      showToast("🔔 নোটিফিকেশন সফলভাবে চালু হয়েছে!");
    } else {
      showToast("নোটিফিকেশন চালু করতে ব্রাউজার সেটিংস থেকে Allow দিন।");
    }
  };

  useEffect(() => {
    if (!messaging) return;
    try {
      return onMessage(messaging, (payload) => {
        const title = payload.notification?.title || 'Language Classroom নোটিশ';
        const body = payload.notification?.body || 'নতুন আপডেট এসেছে!';
        triggerDeviceNotification(title, body);
        showToast(`🔔 ${title}`);
      });
    } catch {}
  }, []);

  // Study Together (Pomodoro Timer)
  useEffect(() => {
    if (!timerRunning) return;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          setXp((x) => x + 50);
          triggerDeviceNotification('Study Together সম্পন্ন!', 'আপনি +50 Bonus XP অর্জন করেছেন!');
          return 25 * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning]);

  // Anti-Cheating Exam Mode Monitor
  useEffect(() => {
    if (!antiCheatMode || quizQuestions.length === 0 || quizFinished) return;
    const handleVisibility = () => {
      if (document.hidden) {
        setCheatWarnings((w) => {
          const next = w + 1;
          showToast(`⚠️ অ্যান্টি-চিটিং সতর্কতা #${next}: পরীক্ষা চলাকালীন ট্যাব পরিবর্তন নিষিদ্ধ!`);
          return next;
        });
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [antiCheatMode, quizQuestions.length, quizFinished]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const userRef = doc(db, 'users', currentUser.uid);
        const autoRole = HOST_EMAILS.includes(currentUser.email?.toLowerCase()) ? 'host' : 'student';
        onSnapshot(userRef, async (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            if (autoRole === 'host' && data.role !== 'host') {
              await updateDoc(userRef, { role: 'host' });
            }
            setUserProfile(data);
            setEditName(data.displayName || currentUser.displayName || '');
            setEditBio(data.bio || '');
            setEditPhoto(data.photoURL || currentUser.photoURL || '');
          } else {
            const newProfile = {
              uid: currentUser.uid,
              email: currentUser.email,
              displayName: currentUser.displayName || 'Student',
              photoURL: currentUser.photoURL || '',
              bio: 'EduNexus AI শিক্ষার্থী',
              role: autoRole,
              xp: 150,
              teacherRequest: false,
              joinedGroups: ['global'],
              createdAt: serverTimestamp()
            };
            await setDoc(userRef, newProfile);
            setUserProfile(newProfile);
            setEditName(newProfile.displayName);
            setEditBio(newProfile.bio);
            setEditPhoto(newProfile.photoURL);
          }
          setAuthLoading(false);
        });
      } else {
        setUserProfile(null);
        setAuthLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);
  useEffect(() => {
    if (!user) return;
    return onSnapshot(collection(db, 'users'), (snap) => {
      setAllUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
  }, [user]);

  useEffect(() => {
    return onSnapshot(collection(db, 'study_groups'), (snap) => {
      setGroups(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
  }, []);

  useEffect(() => {
    const gid = selectedGroupId || 'global';
       const unsubChat = onSnapshot(
            query(
        collection(db, 'group_messages'),
        where('groupId', '==', gid),
        orderBy('clientTime', 'desc'),
        limit(50)
      ),

      { includeMetadataChanges: true },
      (s) => {
        const list = s.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (a.clientTime || 0) - (b.clientTime || 0));
        setGroupMsgs(list);
      }
    );
   
    const unsubNotices = onSnapshot(query(collection(db, 'group_notices'), where('groupId', '==', gid)), (s) => {
      const list = s.docs.map(d => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.clientTime || 0) - (a.clientTime || 0));
      setNotices(list);
      if (list.length > 0 && list[0].clientTime > lastSeenNoticeTimeRef.current) {
        lastSeenNoticeTimeRef.current = list[0].clientTime;
        setUnreadNoticeCount((c) => c + 1);
        triggerDeviceNotification(`📢 ${list[0].title}`, list[0].body);
      }
    });
    const unsubPolls = onSnapshot(query(collection(db, 'group_polls'), where('groupId', '==', gid)), (s) => {
      const list = s.docs.map(d => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.clientTime || 0) - (a.clientTime || 0));
      setPolls(list);
    });
    const unsubRoutines = onSnapshot(query(collection(db, 'group_routines'), where('groupId', '==', gid)), (s) => {
      const list = s.docs.map(d => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (a.clientTime || 0) - (b.clientTime || 0));
      setRoutines(list);
    });
    const unsubResources = onSnapshot(query(collection(db, 'group_resources'), where('groupId', '==', gid)), (s) => {
      const list = s.docs.map(d => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.clientTime || 0) - (a.clientTime || 0));
      setResources(list);
    });
    const unsubHw = onSnapshot(query(collection(db, 'group_homeworks'), where('groupId', '==', gid)), (s) => {
      const list = s.docs.map(d => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.clientTime || 0) - (a.clientTime || 0));
      setHomeworks(list);
    });
    const unsubAtt = onSnapshot(query(collection(db, 'group_attendance'), where('groupId', '==', gid)), (s) => {
      const list = s.docs.map(d => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => b.date.localeCompare(a.date));
      setAttendanceRecords(list);
    });
    const unsubExams = onSnapshot(query(collection(db, 'group_exams'), where('groupId', '==', gid)), (s) => {
      const list = s.docs.map(d => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.clientTime || 0) - (a.clientTime || 0));
      setClassExams(list);
    });
    const unsubClasses = onSnapshot(query(collection(db, 'recorded_classes'), where('groupId', '==', gid)), (s) => {
      const list = s.docs.map(d => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.clientTime || 0) - (a.clientTime || 0));
      setRecordedClasses(list);
    });
    return () => {
      unsubChat(); unsubNotices(); unsubPolls(); unsubRoutines(); unsubResources();
      unsubHw(); unsubAtt(); unsubExams(); unsubClasses();
    };
  }, [selectedGroupId]);
  useEffect(() => {
    localStorage.setItem('edunexus_xp', xp.toString());
    if (user) updateDoc(doc(db, 'users', user.uid), { xp }).catch(() => {});
  }, [xp, user]);

  useEffect(() => {
    localStorage.setItem('edunexus_chat_history', JSON.stringify(messages));

  }, [messages, isTyping]);

useEffect(() => { commEndRef.current?.scrollIntoView({ behavior: 'instant' }); }, [groupMsgs]);
  useEffect(() => { localStorage.setItem('edunexus_flashcards', JSON.stringify(flashcards)); }, [flashcards]);
  useEffect(() => { localStorage.setItem('edunexus_mistakes', JSON.stringify(mistakes)); }, [mistakes]);
  useEffect(() => { localStorage.setItem('edunexus_todos', JSON.stringify(todos)); }, [todos]);
  useEffect(() => { localStorage.setItem('edunexus_target_exam', JSON.stringify(targetExam)); }, [targetExam]);
  useEffect(() => { localStorage.setItem('edunexus_saved_answers', JSON.stringify(savedAnswers)); }, [savedAnswers]);
  useEffect(() => { localStorage.setItem('edunexus_syllabus', JSON.stringify(syllabusItems)); }, [syllabusItems]);

  const addXp = (amount) => setXp((prev) => prev + amount);

  const handleSaveAnswer = (title, text) => {
    setSavedAnswers((prev) => [{ id: Date.now(), title, text, date: new Date().toLocaleDateString('bn-BD') }, ...prev]);
    addXp(10);
    showToast("⭐ Saved Answers-এ সংরক্ষণ হয়েছে!");
  };

  const handleGoogleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      addXp(50);
      showToast("সফলভাবে লগইন হয়েছে! +50 XP");
    } catch (err) {
      showToast("Sign-In ত্রুটি: " + err.message);
    }
  };

  const handleLogout = async () => { await signOut(auth); showToast("সাইন আউট সম্পন্ন হয়েছে।"); };

  const handleVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { showToast("ভয়েস টাইপিংয়ের জন্য Chrome ব্যবহার করুন।"); return; }
    const recognition = new SpeechRecognition();
    recognition.lang = tutorMode === 'Spoken English Partner' ? 'en-US' : 'bn-BD';
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event) => {
      const spoken = event.results[0][0].transcript;
      setInputMsg((prev) => (prev ? `${prev} ${spoken}` : spoken));
    };
    recognition.start();
  };

  const handleSpeakText = (text) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = tutorMode === 'Spoken English Partner' ? 'en-US' : 'bn-BD';
    window.speechSynthesis.speak(utterance);
  };

  const handleTutorImageUpload = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, 4);
    if (files.length === 0) return;
    const compressedList = await Promise.all(files.map((f) => compressImageToBase64(f, 700, 0.65)));
    setTutorImages((prev) => [...prev, ...compressedList].slice(0, 4));
    e.target.value = '';
  };
  const handleSendMessage = async (e) => {
    e?.preventDefault();
    if ((!inputMsg.trim() && tutorImages.length === 0) || isTyping) return;

    const userText = inputMsg.trim() || "এই ছবিটি বিশ্লেষণ করে সমাধান ও ব্যাখ্যা দাও।";
    const imagesToSend = [...tutorImages];
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const updatedMessages = [
      ...messages,
      { id: Date.now(), sender: 'user', text: userText, images: imagesToSend, time: now }
    ];
    setMessages(updatedMessages);
    setInputMsg('');
    setTutorImages([]);
    setIsTyping(true);

    const recentHistory = updatedMessages.slice(-4).map((m) => `${m.sender === 'user' ? 'Student' : 'Tutor'}: ${m.text}`).join('\n');
    const systemPrompts = {
      'Friendly Tutor': 'তুমি একজন বন্ধুত্বপূর্ণ শিক্ষক। সহজ ও শুদ্ধ বাংলায় উদাহরণসহ স্পষ্টভাবে উত্তর দাও।',
      'Answer Sheet Evaluator': 'তুমি একজন কঠোর ও অভিজ্ঞ পরীক্ষক। শিক্ষার্থীর খাতার ছবির উত্তর যাচাই করে ১০-এ নম্বর দাও, ভুল-ত্রুটি চিহ্নিত করো এবং আদর্শ উত্তর লিখে দাও।',
      'Book Page Summary & Translate': 'তুমি একজন অনুবাদক ও পাঠ্যবই বিশেষজ্ঞ। বইয়ের পাতার ছবি বা টেক্সট থেকে সহজ বাংলায় অনুবাদ এবং মূলভাবের সারসংক্ষেপ পয়েন্ট আকারে দাও।',
      'Spoken English Partner': 'Act as a friendly Spoken English and Grammar Coach. Reply in clear conversational English, gently correct any grammar mistakes in the user message, and ask 1 short follow-up question.',
      'Teach the AI': 'তুমি এখন একজন কৌতূহলী ছাত্র এবং ব্যবহারকারী তোমার শিক্ষক। সে যা বোঝাবে তা মন দিয়ে শুনে বলো তুমি কতটা বুঝলে, ১টি পাল্টা প্রশ্ন করো এবং কোনো ভুল থাকলে বিনয়ের সাথে ধরিয়ে দাও।',
      'AI Debate Arena': 'তুমি AI ডিবেট অ্যারেনার বিপক্ষ দলের তার্কিক। ব্যবহারকারীর যুক্তির বিপরীতে শক্তিশালী ও যৌক্তিক পাল্টা যুক্তি দাও এবং শেষে ১০-এ যুক্তির স্কোর দাও।',
      'Step-by-Step Math': 'তুমি একজন গণিত ও বিজ্ঞান বিশেষজ্ঞ। প্রতিটি অঙ্ক ধাপে ধাপে সূত্রসহ সমাধান করো।'
    };
      try {
    const aiMsgId = Date.now() + 1;
    const aiTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    let started = false;

    const reply = await callGeminiFast(
      `আগের কথোপকথন:\n${recentHistory}\n\nবর্তমান ইনপুট: ${userText}`,
      systemPrompts[tutorMode] || systemPrompts['Friendly Tutor'],
      imagesToSend,
      false,
      (partialText) => {
        if (!started) {
          started = true;
          setIsTyping(false);
          setMessages((prev) => [...prev, { id: aiMsgId, sender: 'ai', text: partialText, time: aiTime }]);
        } else {
          setMessages((prev) => prev.map((m) => (m.id === aiMsgId ? { ...m, text: partialText } : m)));
        }
      }
    );

    if (!started) {
      setMessages((prev) => [...prev, { id: aiMsgId, sender: 'ai', text: reply, time: aiTime }]);
    }
    addXp(15);
  } catch (err) {
    setMessages((prev) => [...prev, { id: Date.now() + 1, sender: 'ai', text: `⚠️ ${err.message}`, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
  } finally {
    setIsTyping(false);
  }

  };

  const handleClearChat = () => {
    if (window.confirm('আপনি কি AI Tutor-এর সব চ্যাট মুছে ফেলতে চান?')) {
      setMessages(defaultWelcomeMsg);
      localStorage.removeItem('edunexus_chat_history');
    }
  };

  // Notes, Mind-Map, Mnemonics, Lecture-to-Notes, Suggestion, Assignment, Audio Podcast
  const handleGenerateNotes = async () => {
    if (!noteTopic.trim()) return;
    setLoadingNote(true);
    const promptMap = {
      short_note: `"${noteTopic}" বিষয়ের ওপর পরীক্ষার প্রস্তুতির জন্য একটি গোছানো শর্ট নোট তৈরি করো।`,
      mind_map: `"${noteTopic}" অধ্যায়ের একটি শাখাভিত্তিক টেক্সট মাইন্ড-ম্যাপ (Mind-Map) তৈরি করো যাতে পুরো অধ্যায় এক নজরে মনে থাকে।`,
      mnemonics: `"${noteTopic}" মনে রাখার জন্য মজার বাংলা ছন্দ, শর্টকাট ফর্মুলা ও Mnemonics তৈরি করে দাও।`,
      lecture_notes: `নিচের লেকচার বা পয়েন্টগুলো থেকে হেডিং, সংজ্ঞা ও গুরুত্বপূর্ণ প্রশ্নসহ গোছানো ক্লাস নোট তৈরি করো:\n${noteTopic}`,
      exam_suggestion: `"${noteTopic}" অধ্যায় থেকে আসন্ন পরীক্ষার জন্য সবচেয়ে গুরুত্বপূর্ণ জ্ঞানমূলক, অনুধাবনমূলক ও সৃজনশীল সাজেশন দাও।`,
      assignment_guide: `"${noteTopic}" বিষয়ের ওপর একটি পূর্ণাঙ্গ অ্যাসাইনমেন্ট বা প্রজেক্ট গাইড তৈরি করো (ভূমিকা, মূল আলোচনা ও উপসংহারসহ)।`,
      audio_podcast: `"${noteTopic}" নিয়ে দুজন বন্ধুর কথোপকথনের মতো একটি ১ মিনিটের অডিও পডকাস্ট রিভিশন স্ক্রিপ্ট বাংলায় লেখো।`,
      formula_sheet: `"${noteTopic}" অধ্যায়ের সব গুরুত্বপূর্ণ গাণিতিক বা বৈজ্ঞানিক সূত্র তালিকা আকারে লেখো।`
    };
    try {
      const reply = await callGeminiFast(promptMap[noteType], "তুমি একজন অভিজ্ঞ শিক্ষক। স্পষ্ট পয়েন্ট আকারে শুদ্ধ বাংলায় উত্তর তৈরি করো।");
      setGeneratedNote(reply);
      if (noteType === 'audio_podcast') handleSpeakText(reply);
      addXp(25);
    } catch (err) { showToast(err.message); } finally { setLoadingNote(false); }
  };

  const handleEvalCalculator = () => {
    try {
      const normalized = calcInput
        .replace(/sin\(/g, 'Math.sin(')
        .replace(/cos\(/g, 'Math.cos(')
        .replace(/tan\(/g, 'Math.tan(')
        .replace(/sqrt\(/g, 'Math.sqrt(')
        .replace(/log\(/g, 'Math.log10(')
        .replace(/pi/gi, 'Math.PI')
        .replace(/\^/g, '**');
      // eslint-disable-next-line no-new-func
      const val = Function(`"use strict"; return (${normalized})`)();
      setCalcResult(Number.isFinite(val) ? String(Number(val.toFixed(6))) : 'Error');
    } catch {
      setCalcResult('Error');
    }
  };
  const handleGenerateStudyPlan = async () => {
    if (!targetExam.name.trim()) return;
    setLoadingPlan(true);
    const daysLeft = targetExam.date ? Math.max(1, Math.ceil((new Date(targetExam.date) - new Date()) / (1000 * 60 * 60 * 24))) : 30;
    try {
      const plan = await callGeminiFast(
        `আমার "${targetExam.name}" পরীক্ষার আর মাত্র ${daysLeft} দিন বাকি। আমাকে একটি বাস্তবসম্মত দৈনিক স্টাডি রুটিন ও প্রস্তুতি গাইডলাইন তৈরি করে দাও।`,
        "তুমি একজন দক্ষ স্টাডি কোচ। সংক্ষেপে ও স্পষ্ট পয়েন্ট আকারে শুদ্ধ বাংলায় গাইডলাইন দাও।"
      );
      setStudyPlan(plan);
      addXp(20);
    } catch (err) { showToast(err.message); } finally { setLoadingPlan(false); }
  };

  const handleExplainMistake = async (m) => {
    setExplainingMistakeId(m.id);
    try {
      const exp = await callGeminiFast(
        `প্রশ্ন: "${m.question}"। ভুল উত্তর "${m.yourAnswer}", সঠিক উত্তর "${m.correctAnswer}"। কেন সঠিক উত্তরটি ঠিক তা ২-৩ লাইনে সহজে বুঝিয়ে দাও।`,
        "সহজ ও বন্ধুত্বপূর্ণ বাংলায় ব্যাখ্যা দাও।"
      );
      setMistakes(prev => prev.map(item => item.id === m.id ? { ...item, explanation: exp } : item));
    } finally { setExplainingMistakeId(null); }
  };

  const handleAddTodo = (e) => {
    e.preventDefault();
    if (!todoInput.trim()) return;
    setTodos(prev => [{ id: Date.now(), text: todoInput.trim(), done: false }, ...prev]);
    setTodoInput('');
  };

  const handleToggleTodo = (id) => {
    setTodos(prev => prev.map(t => {
      if (t.id === id) {
        if (!t.done) { addXp(15); showToast("টার্গেট সম্পন্ন! +15 XP"); }
        return { ...t, done: !t.done };
      }
      return t;
    }));
  };

  const handleRequestTeacher = async () => {
    if (!user) return;
    await updateDoc(doc(db, 'users', user.uid), { teacherRequest: true });
    showToast("Teacher আবেদন Host-এর কাছে পাঠানো হয়েছে!");
  };

  const handleToggleUserRole = async (targetUser, newRole) => {
    if (!isHost) return;
    await updateDoc(doc(db, 'users', targetUser.uid), { role: newRole, teacherRequest: false });
    showToast(`${targetUser.displayName}-কে ${newRole.toUpperCase()} করা হয়েছে!`);
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!isTeacherOrHost || !newGroupName.trim()) return;
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    const docRef = await addDoc(collection(db, 'study_groups'), {
      name: newGroupName.trim(), subject: newGroupSubject.trim() || 'General',
      inviteCode: code, teacherId: user.uid, teacherName: userProfile?.displayName || user.displayName,
      members: [user.uid], createdAt: serverTimestamp()
    });
    await updateDoc(doc(db, 'users', user.uid), { joinedGroups: arrayUnion(docRef.id) });
    setNewGroupName(''); setNewGroupSubject(''); setSelectedGroupId(docRef.id);
    showToast(`নতুন গ্রুপ তৈরি হয়েছে! কোড: ${code}`);
  };

  const handleJoinGroupByCode = async (e) => {
    e.preventDefault();
    if (!user || !joinCodeInput.trim()) return;
    const found = groups.find(g => g.inviteCode === joinCodeInput.trim().toUpperCase());
    if (!found) { showToast("ভুল ইনভাইট কোড!"); return; }
    await updateDoc(doc(db, 'study_groups', found.id), { members: arrayUnion(user.uid) });
    await updateDoc(doc(db, 'users', user.uid), { joinedGroups: arrayUnion(found.id) });
    setSelectedGroupId(found.id); setJoinCodeInput('');
    showToast(`"${found.name}" গ্রুপে যুক্ত হয়েছেন!`);
  };

  const handleCommImageSelect = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, 4);
    if (files.length === 0) return;
    const compressedList = await Promise.all(files.map((f) => compressImageToBase64(f, 550, 0.5)));
    setCommImages((prev) => [...prev, ...compressedList].slice(0, 4));
    e.target.value = '';
  };

    const handleSendGroupMsg = async (e) => {
    e.preventDefault();
    if ((!commInput.trim() && commImages.length === 0) || sendingComm) return;
    if (!user && !lcUser) { handleGoogleSignIn(); return; }
    setSendingComm(true);
    const textToSend = commInput.trim();
    const imgsToSend = [...commImages];
    const replyData = replyToMsg ? { name: replyToMsg.username, text: replyToMsg.text || '📷 ছবি' } : null;
    const senderName = isAnonymousMsg
      ? '🕵️ Anonymous Doubt'
      : (lcUser?.name || userProfile?.displayName || user?.displayName || 'Student');
    const senderPhoto = isAnonymousMsg ? '' : (lcUser?.customPhoto || userProfile?.photoURL || user?.photoURL || '');
    const senderId = lcUser?.id || user?.uid || 'guest';
    const nowMs = Date.now();
    const timeFormatted = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newMsgObj = {
      groupId: selectedGroupId || 'global',
      text: textToSend,
      images: imgsToSend,
      image: imgsToSend[0] || '',
      replyTo: replyData,
      uid: senderId,
      username: senderName,
      userPhoto: senderPhoto,
      senderRole: isAnonymousMsg ? 'student' : (lcUser?.role?.toLowerCase() || currentRole),
      isAnonymous: isAnonymousMsg,
      pinned: false,
      likes: [],
      seenBy: [senderName],
      clientTime: nowMs,
      timeStr: timeFormatted
    };

    // সাথে সাথেই রিয়েল-টাইম স্ক্রিনে দেখানো ও ইনপুট ক্লিয়ার করা
    setCommInput('');
    setCommImages([]);
    setReplyToMsg(null);
    setGroupMsgs((prev) => [...prev, { id: 'temp_' + nowMs, ...newMsgObj }]);
    setSendingComm(false);

    try {
      await addDoc(collection(db, 'group_messages'), newMsgObj);
      addXp(5);
            fetch('/api/send-push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `💬 ${senderName} (Language Classroom)`,
          body: textToSend || '📷 একটি ছবি পাঠিয়েছেন'
        })
      }).catch(() => {});

    } catch {
      showToast("ছবি বড় হওয়ায় পাঠানো যায়নি।");
    }
  };
    const handleMarkMessageSeen = async (msg) => {
    if (!msg?.id || (!user && !lcUser)) return;
    const myName = (lcUser?.name || userProfile?.displayName || user?.displayName || 'Student').trim();
    const currentSeen = Array.isArray(msg.seenBy) ? msg.seenBy : [];
    if (currentSeen.includes(myName)) return;
    try {
      const updatedSeen = [...currentSeen, myName];
      await updateDoc(doc(db, 'group_messages', msg.id), { seenBy: updatedSeen });
    } catch (err) {
      console.error('Seen error:', err);
      showToast('❌ Seen error: ' + (err?.code || err?.message));
    }
  };

  const handleMarkNoticeSeen = async (notice) => {
    if (!notice?.id || (!user && !lcUser)) return;
    const myName = (lcUser?.name || userProfile?.displayName || user?.displayName || 'Student').trim();
    const currentSeen = Array.isArray(notice.seenBy) ? notice.seenBy : [];
    if (currentSeen.includes(myName)) return;
    try {
      const updatedSeen = [...currentSeen, myName];
      await updateDoc(doc(db, 'group_notices', notice.id), { seenBy: updatedSeen });
    } catch (err) {
      console.error('Notice seen error:', err);
      showToast('❌ Notice seen error: ' + (err?.code || err?.message));
    }
  };

    useEffect(() => {
    if (activeTab !== 'classroom' || (!user && !lcUser)) return;
    if (groupSubTab === 'chat' && groupMsgs.length > 0) {
      groupMsgs.slice(-15).forEach((m) => handleMarkMessageSeen(m));
    }
    if (groupSubTab === 'notices' && notices.length > 0) {
      notices.forEach((n) => handleMarkNoticeSeen(n));
    }
  }, [activeTab, groupSubTab, groupMsgs.length, notices.length, user, lcUser]);
    useEffect(() => {
    if (activeTab === 'classroom' && groupSubTab === 'chat' && groupMsgs.length > 0) {
            commEndRef.current?.scrollIntoView({ behavior: 'instant', block: 'end' });
    }
  }, [activeTab, groupSubTab, groupMsgs.length]);
  const handleTogglePinMsg = async (msg) => { if (isTeacherOrHost) await updateDoc(doc(db, 'group_messages', msg.id), { pinned: !msg.pinned }); };
  const handleLikeMsg = async (msg) => {
    if (!user) return;
    const currentLikes = msg.likes || [];
    const updated = currentLikes.includes(user.uid) ? currentLikes.filter(id => id !== user.uid) : [...currentLikes, user.uid];
    await updateDoc(doc(db, 'group_messages', msg.id), { likes: updated });
    if (!currentLikes.includes(user.uid)) addXp(5); // Peer-to-Peer Help Reward
  };

  const handlePostNotice = async (e) => {
    e.preventDefault();
    if (!isTeacherOrHost || !noticeTitle.trim() || !noticeBody.trim()) return;
    const titleStr = noticeTitle.trim();
    const bodyStr = noticeBody.trim();
    await addDoc(collection(db, 'group_notices'), {
      groupId: selectedGroupId, title: titleStr, body: bodyStr,
      authorName: userProfile?.displayName || user.displayName, authorRole: currentRole,
      seenBy: [userProfile?.displayName || user.displayName],
      clientTime: Date.now(), dateStr: new Date().toLocaleDateString('bn-BD')
    });
    setNoticeTitle(''); setNoticeBody('');
    showToast("📢 নোটিশ প্রকাশিত হয়েছে!");
            fetch('/api/send-push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: `📢 নতুন নোটিশ: ${titleStr}`,
        body: bodyStr
      })
    }).catch(() => {});


            // === Brevo দিয়ে সকল শিক্ষার্থীর ইমেইলে অটোমেটিক নোটিশ পাঠানো ===
        try {
            const targetEmails = allUsers
                .filter((u) => u.uid !== user?.uid && u.email && u.email.includes('@'))
                .map((u) => u.email.trim().toLowerCase());
            const uniqueEmails = [...new Set(targetEmails)];

            if (uniqueEmails.length > 0) {
                await fetch('https://api.brevo.com/v3/smtp/email', {
                    method: 'POST',
                    headers: {
                        'accept': 'application/json',
                        'api-key': import.meta.env.VITE_BREVO_API_KEY,
 // <-- এখানে আপনার xkeysib-... API Key বসান
                        'content-type': 'application/json'
                    },
                    body: JSON.stringify({
                        sender: {
                            name: 'Language Classroom',
                            email: 'languageclassroombrahmanbaria@gmail.com'
                        },
                        to: [
                            { email: 'languageclassroombrahmanbaria@gmail.com', name: 'Language Classroom' }
                        ],
                        bcc: uniqueEmails.map((em) => ({ email: em })),
                        subject: `📢 Language Classroom: ${titleStr}`,
                        htmlContent: `
                            <div style="font-family:sans-serif;padding:18px;border:2px solid #1D2088;border-radius:12px;background:#f8fafc;">
                                <h2 style="color:#1D2088;margin:0 0 6px;">Language Classroom</h2>
                                <p style="font-size:11px;color:#64748b;margin:0 0 14px;">নতুন নোটিশ প্রকাশিত হয়েছে</p>
                                <h3 style="color:#D32F2F;margin:0 0 10px;">${titleStr}</h3>
                                <p style="font-size:14px;color:#1e293b;white-space:pre-wrap;line-height:1.6;">${bodyStr}</p>
                                <hr style="margin:18px 0;border:none;border-top:1px solid #cbd5e1;" />
                                <p style="font-size:11px;color:#64748b;margin:0;">এটি Language Classroom অ্যাপ থেকে স্বয়ংক্রিয়ভাবে পাঠানো হয়েছে।</p>
                            </div>
                        `
                    })
                });
                showToast(`📧 ${uniqueEmails.length} জন শিক্ষার্থীর ইমেইলে নোটিশ পাঠানো হয়েছে!`);
            }
        } catch (emailErr) {
            console.error('Brevo email error:', emailErr);
        }
  };

  const handleCreatePoll = async (e) => {
    e.preventDefault();
    if (!isTeacherOrHost || !pollQuestion.trim() || !pollOpt1.trim() || !pollOpt2.trim()) return;
    await addDoc(collection(db, 'group_polls'), {
      groupId: selectedGroupId, question: pollQuestion.trim(), opt1: pollOpt1.trim(), opt2: pollOpt2.trim(),
      votes1: [], votes2: [], authorName: userProfile?.displayName || user.displayName, clientTime: Date.now()
    });
    setPollQuestion(''); setPollOpt1(''); setPollOpt2('');
    showToast("📊 লাইভ পোল চালু হয়েছে!");
  };

  const handleVotePoll = async (poll, optionNum) => {
    if (!user) return;
    const v1 = (poll.votes1 || []).filter(id => id !== user.uid);
    const v2 = (poll.votes2 || []).filter(id => id !== user.uid);
    if (optionNum === 1) v1.push(user.uid); else v2.push(user.uid);
    await updateDoc(doc(db, 'group_polls', poll.id), { votes1: v1, votes2: v2 });
  };

  const handleAddRoutine = async (e) => {
    e.preventDefault();
    if (!isTeacherOrHost || !routineForm.time.trim() || !routineForm.subject.trim()) return;
    await addDoc(collection(db, 'group_routines'), {
      groupId: selectedGroupId, day: routineForm.day, time: routineForm.time.trim(),
      subject: routineForm.subject.trim(), liveLink: routineForm.liveLink.trim(),
      teacherName: userProfile?.displayName || user.displayName, clientTime: Date.now()
    });
    setRoutineForm({ day: 'শনিবার', time: '', subject: '', liveLink: '' });
    showToast("ক্লাস রুটিন যুক্ত হয়েছে!");
  };

  const handleAddResource = async (e) => {
    e.preventDefault();
    if (!isTeacherOrHost || !resForm.title.trim() || !resForm.url.trim()) return;
    await addDoc(collection(db, 'group_resources'), {
      groupId: selectedGroupId, title: resForm.title.trim(), subject: resForm.subject.trim() || 'General',
      url: resForm.url.trim(), teacherName: userProfile?.displayName || user.displayName, clientTime: Date.now()
    });
    setResForm({ title: '', subject: '', url: '' });
    showToast("📚 লাইব্রেরিতে ফাইল যুক্ত হয়েছে!");
  };

    const [hwTeacherImage, setHwTeacherImage] = useState('');

  const handleTeacherHwImagePick = (file) => {
  if (!file) return;
  if (file.size > 900 * 1024) {
    showToast('⚠️ ছবিটি অনেক বড় (৯০০ KB-এর বেশি)। অনুগ্রহ করে একটু ছোট ছবি বা স্ক্রিনশট দিন।');
    return;
  }
  const reader = new FileReader();
  reader.onload = (e) => {
    setHwTeacherImage(e.target.result);
  };
  reader.readAsDataURL(file);
};


  const handleAddHomework = async (e) => {
    e.preventDefault();
    if (!isTeacherOrHost || (!hwTitle.trim() && !hwTeacherImage)) return;
    await addDoc(collection(db, 'group_homeworks'), {
      groupId: selectedGroupId,
      title: hwTitle.trim() || 'হোমওয়ার্ক (ছবি দেখুন)',
      dueDate: hwDue || 'পরবর্তী ক্লাস',
      image: hwTeacherImage || '',
      teacherName: userProfile?.displayName || user.displayName,
      completedBy: [],
      clientTime: Date.now()
    });
    setHwTitle('');
    setHwDue('');
    setHwTeacherImage('');
    showToast('✅ হোমওয়ার্ক দেওয়া হয়েছে!');
  };

  const handleToggleHomeworkDone = async (hw) => {
    if (!user) return;
    const list = hw.completedBy || [];
    const exists = list.some(item => item.uid === user.uid);
    const updated = exists ? list.filter(item => item.uid !== user.uid) : [...list, { uid: user.uid, name: userProfile?.displayName || user.displayName }];
    await updateDoc(doc(db, 'group_homeworks', hw.id), { completedBy: updated });
    if (!exists) { addXp(20); showToast("হোমওয়ার্ক জমা হয়েছে! +20 XP"); }
  };
  // হোমওয়ার্ক সাবমিশন ও গ্রেডিং স্টেট
  const [hwSubmissions, setHwSubmissions] = useState([]);
  const [hwNoteMap, setHwNoteMap] = useState({});
  const [hwImageMap, setHwImageMap] = useState({});
  const [hwGradeMap, setHwGradeMap] = useState({});
  const [hwFeedbackMap, setHwFeedbackMap] = useState({});
  const [activeVideo, setActiveVideo] = useState(null);
  const [videoComments, setVideoComments] = useState([]);
const [videoCommentInput, setVideoCommentInput] = useState('');
const [videoLikes, setVideoLikes] = useState([]);

// সক্রিয় ভিডিওর লাইক ও কমেন্ট রিয়েল-টাইমে লোড করা
useEffect(() => {
  if (!activeVideo?.id) return;

  const unsubComments = onSnapshot(
    query(collection(db, 'video_comments'), where('videoId', '==', activeVideo.id)),
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (a.clientTime || 0) - (b.clientTime || 0));
      setVideoComments(list);
    }
  );
  const unsubLikes = onSnapshot(doc(db, 'recorded_classes', activeVideo.id), (snap) => {
    if (snap.exists()) {
      setVideoLikes(snap.data().likes || []);
    }
  });

  return () => {
    unsubComments();
    unsubLikes();
  };
}, [activeVideo?.id]);

// লাইক টগল করার ফাংশন
const handleToggleVideoLike = async () => {
  if (!activeVideo?.id) return;
  const myId = lcUser?.id || user?.uid;
  if (!myId) {
    showToast('লাইক দিতে অনুগ্রহ করে সাইন-ইন করুন।');
    return;
  }
  const ref = doc(db, 'recorded_classes', activeVideo.id);
  const updated = videoLikes.includes(myId)
    ? videoLikes.filter((id) => id !== myId)
    : [...videoLikes, myId];
  await updateDoc(ref, { likes: updated });
};

// কমেন্ট পাঠানোর ফাংশন
const handleSendVideoComment = async (e) => {
  e.preventDefault();
  if (!videoCommentInput.trim() || !activeVideo?.id) return;
  const myName = lcUser?.name || userProfile?.displayName || user?.displayName || 'Student';
  await addDoc(collection(db, 'video_comments'), {
    videoId: activeVideo.id,
    text: videoCommentInput.trim(),
    senderName: myName,
    senderRole: currentRole,
    uid: lcUser?.id || user?.uid || 'guest',
    clientTime: Date.now(),
    timeStr: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  });
  setVideoCommentInput('');
  addXp(5);
};
// কাস্টম ইউটিউব প্লেয়ার কন্ট্রোল স্টেট ও রেফ
const ytPlayerRef = useRef(null);
const playerContainerRef = useRef(null);
const lastTapRef = useRef({ time: 0, side: '' });
const [ytPlaying, setYtPlaying] = useState(false);
const [ytCurrentTime, setYtCurrentTime] = useState(0);
const [ytDuration, setYtDuration] = useState(0);
const [ytSpeed, setYtSpeed] = useState(1);
const [ytIsFullscreen, setYtIsFullscreen] = useState(false);
const [showControls, setShowControls] = useState(true);
const [seekFeedback, setSeekFeedback] = useState(null); // '-10s' বা '+10s'

// YouTube Video ID বের করার হেল্পার
const extractYtId = (url = '') => {
  const m = url.match(/(?:embed\/|v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
};

// সময় ফরম্যাট করার হেল্পার (mm:ss)
const formatYtTime = (sec = 0) => {
  const s = Math.floor(sec || 0);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
};

// YouTube IFrame API লোড ও প্লেয়ার চালু করা
useEffect(() => {
  if (!activeVideo?.embedUrl) return;
  const videoId = extractYtId(activeVideo.embedUrl);
  if (!videoId) return;

  let interval;
  const initPlayer = () => {
    if (!window.YT || !window.YT.Player) return;
    if (ytPlayerRef.current?.destroy) {
      ytPlayerRef.current.destroy();
    }
    ytPlayerRef.current = new window.YT.Player('custom-yt-player', {
      videoId,
      playerVars: {
        controls: 0,          // ইউটিউবের সব বাটন বন্ধ
        disablekb: 1,
        modestbranding: 1,
        rel: 0,
        iv_load_policy: 3,
        fs: 0,                // ইউটিউবের ফুলস্ক্রিন বন্ধ
        playsinline: 1
      },
      events: {
        onReady: (e) => {
          setYtDuration(e.target.getDuration() || 0);
          setYtSpeed(1);
          setShowControls(true);
        },
        onStateChange: (e) => {
          setYtPlaying(e.data === window.YT.PlayerState.PLAYING);
          if (e.data === window.YT.PlayerState.PLAYING) {
            setYtDuration(e.target.getDuration() || 0);
          }
        }
      }
    });

    interval = setInterval(() => {
      if (ytPlayerRef.current?.getCurrentTime) {
        setYtCurrentTime(ytPlayerRef.current.getCurrentTime() || 0);
      }
    }, 500);
  };

  if (window.YT && window.YT.Player) {
    initPlayer();
  } else {
    if (!document.getElementById('yt-iframe-api')) {
      const tag = document.createElement('script');
      tag.id = 'yt-iframe-api';
      tag.src = 'https://www.youtube.com/iframe_api';
      document.body.appendChild(tag);
    }
    window.onYouTubeIframeAPIReady = initPlayer;
  }

  return () => {
    clearInterval(interval);
    if (ytPlayerRef.current?.destroy) {
      ytPlayerRef.current.destroy();
      ytPlayerRef.current = null;
    }
    setYtPlaying(false);
    setYtCurrentTime(0);
    setYtDuration(0);
  };
}, [activeVideo?.embedUrl]);

// Play / Pause টগল
const toggleYtPlay = () => {
  const p = ytPlayerRef.current;
  if (!p) return;
  if (ytPlaying) {
    p.pauseVideo();
  } else {
    p.playVideo();
  }
};

// ১০ সেকেন্ড আগানো / পেছানো
const seekYtBy = (seconds) => {
  const p = ytPlayerRef.current;
  if (!p?.getCurrentTime) return;
  const next = Math.max(0, Math.min(ytDuration, p.getCurrentTime() + seconds));
  p.seekTo(next, true);
  setYtCurrentTime(next);
  setSeekFeedback(seconds > 0 ? '+10 সেকেন্ড ⏩' : '⏪ -10 সেকেন্ড');
  setTimeout(() => setSeekFeedback(null), 700);
};

// স্লাইডার থেকে আগানো-পেছানো
const handleYtSeekBar = (e) => {
  const val = Number(e.target.value);
  setYtCurrentTime(val);
  ytPlayerRef.current?.seekTo(val, true);
};
// স্পিড পরিবর্তন
const handleYtSpeedChange = (spd) => {
  setYtSpeed(spd);
  ytPlayerRef.current?.setPlaybackRate(spd);
};

// ডাবল ট্যাপ হ্যান্ডলার (বাম: -10s, ডান: +10s, সিঙ্গেল ট্যাপ: কন্ট্রোল দেখান/লুকান)
const handlePlayerTap = (side) => {
  const now = Date.now();
  if (now - lastTapRef.current.time < 300 && lastTapRef.current.side === side) {
    seekYtBy(side === 'right' ? 10 : -10);
    lastTapRef.current = { time: 0, side: '' };
  } else {
    lastTapRef.current = { time: now, side };
    setShowControls((prev) => !prev);
  }
};

// কাস্টম ফুলস্ক্রিন (কোনো www.youtube.com মেসেজ আসবে না)
const toggleCustomFullscreen = () => {
  const el = playerContainerRef.current;
  if (!el) return;
  if (!document.fullscreenElement) {
    el.requestFullscreen?.().then(() => setYtIsFullscreen(true)).catch(() => setYtIsFullscreen(true));
  } else {
    document.exitFullscreen?.().then(() => setYtIsFullscreen(false)).catch(() => setYtIsFullscreen(false));
  }
};

const [examAnswers, setExamAnswers] = useState({});
const [examSubmitted, setExamSubmitted] = useState({});
const [examSubmissions, setExamSubmissions] = useState([]);

useEffect(() => {
  if (!user) return;
  const unsub = onSnapshot(collection(db, 'exam_submissions'), (snap) => {
    setExamSubmissions(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
  return () => unsub();
}, [user]);
// টাইমড ও ছবি-ভিত্তিক পরীক্ষার স্টেট
const [timedExams, setTimedExams] = useState([]);
const [timedExamForm, setTimedExamForm] = useState({
  title: '',
  durationMinutes: 10,
  rules: '১. নির্ধারিত সময়ের মধ্যে পরীক্ষা শেষ করতে হবে।\n২. সময় শেষ হলে উত্তর স্বয়ংক্রিয়ভাবে জমা হয়ে যাবে।\n৩. পরীক্ষা চলাকালীন পেজ রিফ্রেশ করবেন না।',
  image: '',
  questions: []
});
const [selectedTimedExam, setSelectedTimedExam] = useState(null);
const [activeTimedExam, setActiveTimedExam] = useState(null);
const [timedSecondsLeft, setTimedSecondsLeft] = useState(0);
const [timedAnswers, setTimedAnswers] = useState({});
const [timedAnswerNote, setTimedAnswerNote] = useState('');
const [timedAnswerImage, setTimedAnswerImage] = useState('');
const [timedGradeMap, setTimedGradeMap] = useState({});
const [timedFeedbackMap, setTimedFeedbackMap] = useState({});
const [viewingTimedResult, setViewingTimedResult] = useState(null);

useEffect(() => {
  if (!user) return;
  const unsub = onSnapshot(collection(db, 'timed_exams'), (snap) => {
    setTimedExams(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
  return () => unsub();
}, [user]);
// কাউন্টডাউন টাইমার (সময় শেষ হলে অটো সাবমিট)
useEffect(() => {
  if (!activeTimedExam || timedSecondsLeft <= 0) return;
  const timer = setInterval(() => {
    setTimedSecondsLeft((prev) => {
      if (prev <= 1) {
        clearInterval(timer);
        handleSubmitTimedExam(activeTimedExam, true);
        return 0;
      }
      return prev - 1;
    });
  }, 1000);
  return () => clearInterval(timer);
}, [activeTimedExam, timedSecondsLeft]);


  useEffect(() => {
    if (!user) return;
    const unsub = onSnapshot(collection(db, 'homework_submissions'), (snap) => {
      setHwSubmissions(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, [user]);

  const handleHwImagePick = (hwId, file) => {
  if (!file) return;
  if (file.size > 900 * 1024) {
    showToast('⚠️ ছবিটি অনেক বড় (৯০০ KB-এর বেশি)। অনুগ্রহ করে একটু ছোট ছবি বা স্ক্রিনশট দিন।');
    return;
  }
  const reader = new FileReader();
  reader.onload = (e) => {
    setHwImageMap((prev) => ({
      ...prev,
      [hwId]: e.target.result
    }));
  };
  reader.readAsDataURL(file);
};


  const handleSubmitHomework = async (hwId) => {
    const note = (hwNoteMap[hwId] || '').trim();
    const image = hwImageMap[hwId] || '';
    if (!note && !image) {
      showToast('অনুগ্রহ করে খাতার ছবি দিন অথবা উত্তর লিখুন!');
      return;
    }
    try {
      await addDoc(collection(db, 'homework_submissions'), {
        hwId,
        studentUid: user?.uid || '',
        studentName: userProfile?.displayName || user?.displayName || 'Student',
        note,
        image,
        grade: '',
        feedback: '',
        submittedAt: new Date().toISOString()
      });
      setHwNoteMap((prev) => ({ ...prev, [hwId]: '' }));
      setHwImageMap((prev) => ({ ...prev, [hwId]: '' }));
      showToast('✅ হোমওয়ার্ক সফলভাবে জমা হয়েছে!');
    } catch {
      showToast('জমা দিতে সমস্যা হয়েছে, আবার চেষ্টা করুন।');
    }
  };

  const handleGradeHomework = async (subId) => {
    const grade = (hwGradeMap[subId] || '').trim();
    const feedback = (hwFeedbackMap[subId] || '').trim();
    if (!grade && !feedback) {
      showToast('নম্বর অথবা মন্তব্য লিখুন!');
      return;
    }
    try {
      await updateDoc(doc(db, 'homework_submissions', subId), {
        grade,
        feedback,
        gradedBy: userProfile?.displayName || 'Teacher',
        gradedAt: new Date().toISOString()
      });
      showToast('✅ মূল্যায়ন সেভ হয়েছে!');
    } catch {
      showToast('মূল্যায়ন সেভ করতে সমস্যা হয়েছে।');
    }
  };

  const handleSaveAttendance = async () => {
    if (!isTeacherOrHost) return;
    const recordsArray = Object.entries(attMap).map(([uid, status]) => {
      const st = allUsers.find(u => u.uid === uid);
      return { uid, name: st?.displayName || 'Student', status };
    });
    if (recordsArray.length === 0) { showToast("অন্তত একজন শিক্ষার্থীর উপস্থিতি দিন।"); return; }
    await addDoc(collection(db, 'group_attendance'), {
      groupId: selectedGroupId, date: attDate, takenBy: userProfile?.displayName || user.displayName, records: recordsArray
    });
    showToast(`${attDate} তারিখের উপস্থিতি সেভ হয়েছে!`);
  };

  const handleSaveClassExam = async (e) => {
  e.preventDefault();
  if (!isTeacherOrHost || !examForm.title.trim()) return;
  const type = examForm.type || 'MCQ';
  const payload = {
    groupId: selectedGroupId || 'global',
    title: examForm.title.trim(),
    type,
    dateTime: (examForm.dateTime || '').trim(),
    venue: type === 'অফলাইন' ? (examForm.venue || '').trim() : '',
    totalMarks: type === 'অফলাইন' ? (examForm.totalMarks || '').trim() : '',
    syllabus: type === 'অফলাইন' ? (examForm.syllabus || '').trim() : '',
    questions: type === 'অফলাইন'
      ? []
      : (examForm.questions || []).filter((q) => (q.question || '').trim()),
    updatedBy: userProfile?.displayName || user.displayName,
    clientTime: Date.now()
  };
  if (editingExamId) {
    await updateDoc(doc(db, 'group_exams', editingExamId), payload);
    setEditingExamId(null);
  } else {
    await addDoc(collection(db, 'group_exams'), payload);
  }
  setExamForm({
    title: '',
    type: 'MCQ',
    dateTime: '',
    venue: '',
    totalMarks: '',
    syllabus: '',
    questions: [{ question: '', optA: '', optB: '', optC: '', optD: '', correctOption: '' }]
  });
  showToast(type === 'অফলাইন' ? "অফলাইন পরীক্ষার নোটিশ প্রকাশ হয়েছে!" : "সবগুলো প্রশ্নসহ পরীক্ষা প্রকাশ হয়েছে!");
};

const handleSubmitClassExam = async (ex, qList, userAns) => {
  const gradableCount = qList.filter(
    (q) => q.correctOption !== '' && q.correctOption !== undefined
  ).length;
  const correctCount = qList.reduce((acc, q, idx) => {
    if (
      q.correctOption !== '' &&
      q.correctOption !== undefined &&
      String(userAns[idx]) === String(q.correctOption)
    ) {
      return acc + 1;
    }
    return acc;
  }, 0);
  const scorePercent =
    gradableCount > 0 ? Math.round((correctCount / gradableCount) * 100) : 0;
  // ল্যাঙ্গুয়েজ ক্লাসরুমে যে নামে এপ্রুভ হয়েছে সেটি আগে নেওয়া হবে
  const approvedName =
    userProfile?.displayName ||
    user?.displayName ||
    'Student';

  try {
    await addDoc(collection(db, 'exam_submissions'), {
      examId: ex.id,
      groupId: selectedGroupId || 'global',
      studentUid: user?.uid || '',
      studentName: approvedName,
      score: correctCount,
      total: gradableCount,
      percent: scorePercent,
      submittedAt: new Date().toISOString(),
      clientTime: Date.now()
    });
    setExamSubmitted((prev) => ({ ...prev, [ex.id]: true }));
    showToast('🎉 পরীক্ষা সাবমিট হয়েছে! আপনার ফলাফল জমা পড়েছে।');
  } catch (err) {
    console.error(err);
    showToast('❌ ফলাফল জমা দিতে সমস্যা হয়েছে।');
  }
};
const handleSaveTimedExam = async (e) => {
  e.preventDefault();
  if (!isTeacherOrHost || !timedExamForm.title.trim()) return;
  try {
    await addDoc(collection(db, 'timed_exams'), {
      title: timedExamForm.title.trim(),
      durationMinutes: Number(timedExamForm.durationMinutes) || 10,
      rules: timedExamForm.rules.trim(),
      image: timedExamForm.image || '',
      questions: timedExamForm.questions || [],
      createdBy: userProfile?.displayName || user?.displayName || 'Teacher',
      clientTime: Date.now()
    });
    setTimedExamForm({
      title: '',
      durationMinutes: 10,
      rules: '১. নির্ধারিত সময়ের মধ্যে পরীক্ষা শেষ করতে হবে।\n২. সময় শেষ হলে উত্তর স্বয়ংক্রিয়ভাবে জমা হয়ে যাবে।\n৩. পরীক্ষা চলাকালীন পেজ রিফ্রেশ করবেন না।',
      image: '',
      questions: []
    });
    showToast('✅ নতুন টাইমড পরীক্ষা প্রকাশ হয়েছে!');
  } catch (err) {
    console.error(err);
    showToast('❌ পরীক্ষা সেভ করতে সমস্যা হয়েছে।');
  }
};

const handleSubmitTimedExam = async (examObj, isAuto = false) => {
  if (!examObj) return;
  const approvedName = userProfile?.displayName || user?.displayName || 'Student';
  try {
    await addDoc(collection(db, 'exam_submissions'), {
      examId: examObj.id,
      examTitle: examObj.title,
      type: 'timed',
      studentUid: user?.uid || '',
      studentName: approvedName,
      answerNote: timedAnswerNote.trim(),
      answerImage: timedAnswerImage || '',
      mcqAnswers: timedAnswers,
      autoSubmitted: isAuto,
      submittedAt: new Date().toISOString(),
      clientTime: Date.now()
    });
    setActiveTimedExam(null);
    setTimedAnswerNote('');
    setTimedAnswerImage('');
    setTimedAnswers({});
    showToast(isAuto ? '⏰ সময় শেষ! উত্তর স্বয়ংক্রিয়ভাবে জমা হয়েছে।' : '🎉 আপনার পরীক্ষা সফলভাবে জমা হয়েছে!');
  } catch (err) {
    console.error(err);
    showToast('❌ জমা দিতে সমস্যা হয়েছে।');
  }
};
const handleGradeTimedExam = async (subId) => {
  const grade = (timedGradeMap[subId] || '').trim();
  const feedback = (timedFeedbackMap[subId] || '').trim();
  if (!grade && !feedback) {
    showToast('নম্বর অথবা মন্তব্য লিখুন!');
    return;
  }
  try {
    await updateDoc(doc(db, 'exam_submissions', subId), {
      grade,
      feedback,
      gradedBy: userProfile?.displayName || user?.displayName || 'Teacher',
      gradedAt: new Date().toISOString()
    });
    showToast('✅ নম্বর ও মন্তব্য সেভ হয়েছে!');
  } catch (err) {
    console.error(err);
    showToast('❌ সেভ করতে সমস্যা হয়েছে।');
  }
};

  const handleAddRecordedClass = async (e) => {
    e.preventDefault();
    if (!isTeacherOrHost || !classForm.title.trim() || !classForm.videoUrl.trim()) return;
    await addDoc(collection(db, 'recorded_classes'), {
      groupId: selectedGroupId, title: classForm.title.trim(), videoUrl: classForm.videoUrl.trim(),
      notes: classForm.notes.trim(), teacherName: userProfile?.displayName || user.displayName,
      clientTime: Date.now(), dateStr: new Date().toLocaleDateString('bn-BD')
    });
    setClassForm({ title: '', videoUrl: '', notes: '' });
    showToast("রেকর্ডেড ক্লাস যুক্ত হয়েছে!");
        fetch('/api/send-push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: "🔥 Don't Miss: New Class is Here",
        body: classForm.title.trim() || 'A new video lecture has been uploaded to your classroom.'
      })
    }).catch(() => {});

  };

  const handleProfilePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageToBase64(file, 300, 0.7);
    setEditPhoto(compressed);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: editName.trim() || user.displayName,
        bio: editBio.trim(),
        photoURL: editPhoto
      });
      showToast("প্রোফাইল আপডেট হয়েছে!");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleGenerateQuiz = async () => {
    if (!examTopic.trim()) return;
    setLoadingQuiz(true);
    setQuizQuestions([]);
    setQuizFinished(false);
    setCurrentQIndex(0);
    setQuizScore(0);
    setRivalScore(0);
    setCheatWarnings(0);
    setSelectedOption(null);
    const prompt = `"${examTopic}" বিষয়ের ওপর ৫টি MCQ প্রশ্ন তৈরি করো শুদ্ধ বাংলায়। শুধুমাত্র JSON ফরম্যাটে উত্তর দেবে:
[{"question": "প্রশ্ন", "options": ["ক", "খ", "গ", "ঘ"], "correctIndex": 0, "explanation": "সংক্ষিপ্ত ব্যাখ্যা"}]`;
    try {
      const raw = await callGeminiFast(prompt, "Always respond with valid raw JSON array only.", null, true);
      const parsed = JSON.parse(raw.replace(/```json|```/g, '').trim());
      if (Array.isArray(parsed) && parsed.length > 0) setQuizQuestions(parsed);
    } catch (err) {
      showToast("কুইজ তৈরিতে সমস্যা: " + err.message);
    } finally {
      setLoadingQuiz(false);
    }
  };

  const handleOptionSelect = (idx) => {
    if (selectedOption !== null) return;
    setSelectedOption(idx);
    const currentQ = quizQuestions[currentQIndex];
    if (battleMode && Math.random() > 0.4) setRivalScore((r) => r + 1);
    if (idx === currentQ.correctIndex) {
      setQuizScore((s) => s + 1);
      addXp(20);
    } else {
      setMistakes(prev => [
        {
          id: Date.now(),
          topic: examTopic,
          question: currentQ.question,
          yourAnswer: currentQ.options[idx],
          correctAnswer: currentQ.options[currentQ.correctIndex],
          explanation: currentQ.explanation
        },
        ...prev
      ]);
    }
  };

  const handleGenerateFlashcards = async () => {
    if (!flashTopic.trim()) return;
    setLoadingFlash(true);
    const prompt = `"${flashTopic}" বিষয়ের ওপর ৬টি ফ্ল্যাশকার্ড তৈরি করো শুদ্ধ বাংলায়। শুধুমাত্র JSON ফরম্যাটে উত্তর দেবে: [{"front": "প্রশ্ন বা সূত্র", "back": "উত্তর বা সংজ্ঞা"}]`;
    try {
      const raw = await callGeminiFast(prompt, "Respond strictly with valid JSON array.", null, true);
      const parsed = JSON.parse(raw.replace(/```json|```/g, '').trim());
      if (Array.isArray(parsed) && parsed.length > 0) {
        setFlashcards(parsed);
        setCardIndex(0);
        setIsFlipped(false);
        addXp(25);
      }
    } catch (err) {
      showToast("ফ্ল্যাশকার্ড তৈরিতে সমস্যা: " + err.message);
    } finally {
      setLoadingFlash(false);
    }
  };

  const activeGroupObj = groups.find(g => g.id === selectedGroupId);
  const myAccessibleGroups = isHost
    ? groups
    : groups.filter(g => g.teacherId === user?.uid || (g.members || []).includes(user?.uid));
  const groupMembers = selectedGroupId === 'global'
    ? allUsers
    : allUsers.filter(u => (activeGroupObj?.members || []).includes(u.uid));

  const myTotalClasses = attendanceRecords.filter(rec => (rec.records || []).some(r => r.uid === user?.uid)).length;
  const myPresentClasses = attendanceRecords.filter(rec => (rec.records || []).some(r => r.uid === user?.uid && r.status === 'উপস্থিত')).length;
  const myAttendancePercent = myTotalClasses > 0 ? Math.round((myPresentClasses / myTotalClasses) * 100) : 100;
  const myDoneHwCount = homeworks.filter(hw => (hw.completedBy || []).some(item => item.uid === user?.uid)).length;
  const daysToTargetExam = targetExam.date ? Math.max(0, Math.ceil((new Date(targetExam.date) - new Date()) / (1000 * 60 * 60 * 24))) : null;
  const syllabusProgressPct = syllabusItems.length ? Math.round((syllabusItems.filter(s => s.done).length / syllabusItems.length) * 100) : 0;

  const pinnedMessages = groupMsgs.filter(m => m.pinned);
  const formatTime = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

 const bgMain = darkMode ? 'bg-matte-dot text-slate-100' : 'bg-[#F8FAFC] text-slate-900';
const cardBg = darkMode ? 'card-matte border-white/10 shadow-lg' : 'bg-white border-slate-200/90 shadow-sm';
  const inputBg = darkMode ? 'bg-[#182032] border-slate-700/80 text-white placeholder-slate-400' : 'bg-slate-50 border-slate-300 text-slate-900';

  const roleBadge = () => {
    if (currentRole === 'host') return <span className="bg-amber-400 text-slate-950 text-[9px] font-extrabold px-2 py-0.5 rounded-full flex items-center gap-0.5"><Shield className="w-2.5 h-2.5" /> HOST</span>;
    if (currentRole === 'teacher') return <span className="bg-emerald-400 text-slate-950 text-[9px] font-extrabold px-2 py-0.5 rounded-full flex items-center gap-0.5"><UserCheck className="w-2.5 h-2.5" /> TEACHER</span>;
    return <span className="bg-white/20 text-white text-[9px] font-bold px-2 py-0.5 rounded-full">STUDENT</span>;
  };
    if (!user && !showAuthForm) {
    return (
      <div className={`min-h-screen flex flex-col justify-between px-5 py-8 ${bgMain}`}>
        {/* টপ ব্র্যান্ড হেডার */}
        <header className="max-w-md mx-auto w-full flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
            <img
              src="/IMG_20261215_201328.jpg"
              alt="Language Classroom"
              className="w-11 h-9 rounded-lg object-contain bg-white p-0.5 border border-slate-300 shadow-sm shrink-0"
            />
            <div>
              <h1 className="text-base font-extrabold tracking-tight leading-none">Language Classroom</h1>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-blue-500">Smart Learning</span>
            </div>
          </div>
          <button
            onClick={() => setShowAuthForm(true)}
            className="text-xs font-semibold px-3.5 py-2 rounded-lg border border-slate-700/50 hover:bg-slate-800/40 transition"
          >
            Sign In
          </button>
        </header>

        {/* হিরো সেকশন */}
        <main className="max-w-md mx-auto w-full my-auto py-8 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-semibold bg-blue-500/10 text-blue-500 border border-blue-500/20">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Next-Gen AI Classroom &amp; Tutor</span>
          </div>

          <div className="space-y-3">
            <h2 className="text-3xl font-extrabold tracking-tight leading-[1.2]">
              স্মার্ট ক্লাসরুম এবং পার্সোনাল <span className="text-blue-500">AI টিউটর</span> এখন এক প্ল্যাটফর্মে।
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              যেকোনো প্রশ্নের ছবি তুলে ধাপে ধাপে সমাধান নিন, প্রাইভেট ব্যাচে যুক্ত হোন এবং লাইভ কুইজ ও রুটিনের মাধ্যমে পড়াশোনা গুছিয়ে রাখুন।
            </p>
          </div>

          {/* প্রফেশনাল ফিচার কার্ডস */}
          <div className="grid grid-cols-1 gap-2.5 pt-2">
            <div className={`p-3.5 rounded-xl border flex items-start gap-3 ${cardBg}`}>
              <div className="p-2 rounded-lg bg-blue-500/10 text-blue-500 shrink-0">
                <Brain className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold">Visual AI Problem Solver</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">গণিত ও বিজ্ঞানের প্রশ্নের ছবি তুলে তাৎক্ষণিক ব্যাখ্যা ও অডিও শুনুন।</p>
              </div>
            </div>

            <div className={`p-3.5 rounded-xl border flex items-start gap-3 ${cardBg}`}>
              <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500 shrink-0">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold">Collaborative Smart Classroom</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">রোল-বেসড কন্ট্রোল, অ্যানোনিমাস ডাউট, পোল এবং রিয়েল-টাইম নোটিশ।</p>
              </div>
            </div>
          </div>

          <div className="pt-2 space-y-2.5">
            <button
              onClick={() => setShowAuthForm(true)}
              className="w-full py-3.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-all active:scale-[0.98]"
            >
              <span>Get Started Free</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </main>

        {/* প্রফেশনাল ফুটার */}
                <footer className="max-w-md mx-auto w-full text-center border-t border-slate-800/50 pt-4 space-y-1">
          <p className="text-[11px] text-slate-500 font-medium">
            © {new Date().getFullYear()} Language Classroom • All Rights Reserved
          </p>
          <p className="text-[11px] text-slate-400">
            Founded & Developed by <span className="text-blue-400 font-semibold">Tonmoy Sarker Udoy</span>
          </p>
        </footer>
      
      </div>
    );
  }
  return (
    <div className={`min-h-screen flex flex-col font-sans transition-colors duration-300 ${bgMain}`}>
      {toastMsg && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-indigo-600 text-white px-4 py-2 rounded-full text-xs font-bold shadow-2xl border border-indigo-400/50 animate-bounce">
          {toastMsg}
        </div>
      )}
            {showLcPortalModal && (
        <div onClick={() => setShowLcPortalModal(false)} className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-sm rounded-2xl border p-5 shadow-2xl space-y-4 ${cardBg}`}>
            <div className="flex items-center justify-between border-b border-slate-700/40 pb-2.5">
              <div>
                <h3 className="text-sm font-bold text-blue-500">Language Classroom Portal</h3>
                <p className="text-[11px] text-slate-400">সদস্য লগইন অথবা নতুন অনুমোদনের আবেদন</p>
              </div>
              <button onClick={() => setShowLcPortalModal(false)} className="text-slate-400 hover:text-rose-500"><X className="w-4 h-4" /></button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-900/60 border border-slate-800">
              <button
                type="button"
                onClick={() => setLcModalMode('login')}
                className={`py-1.5 rounded-lg text-xs font-bold transition ${lcModalMode === 'login' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}
              >
                সদস্য লগইন
              </button>
              <button
                type="button"
                onClick={() => setLcModalMode('apply')}
                className={`py-1.5 rounded-lg text-xs font-bold transition ${lcModalMode === 'apply' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}
              >
                নম্বর দিয়ে আবেদন
              </button>
            </div>

            {lcModalMode === 'login' ? (
              <form onSubmit={handleLcSecureLogin} className="space-y-3">
                <input
                  type="text"
                  placeholder="অনুমোদিত রোল অথবা মোবাইল নম্বর"
                  value={lcInputId}
                  onChange={(e) => setLcInputId(e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs outline-none focus:border-blue-500 ${inputBg}`}
                  required
                />
                <input
                  type="password"
                  placeholder="হোস্ট প্রদত্ত পাসওয়ার্ড"
                  value={lcInputPass}
                  onChange={(e) => setLcInputPass(e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs outline-none focus:border-blue-500 ${inputBg}`}
                  required
                />
                <button type="submit" disabled={lcLoading} className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold">
                  {lcLoading ? 'যাচাই হচ্ছে...' : 'লগইন করুন'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleLcApply} className="space-y-3">
                <input
                  type="text"
                  placeholder="আপনার পুরো নাম"
                  value={lcApplyName}
                  onChange={(e) => setLcApplyName(e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs outline-none focus:border-blue-500 ${inputBg}`}
                  required
                />
                <input
                  type="tel"
                  placeholder="মোবাইল নম্বর (যেমন: 017XXXXXXXX)"
                  value={lcApplyPhone}
                  onChange={(e) => setLcApplyPhone(e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs outline-none focus:border-blue-500 ${inputBg}`}
                  required
                />
                <select
                  value={lcApplyRole}
                  onChange={(e) => setLcApplyRole(e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs outline-none ${inputBg}`}
                >
                  <option value="Student">শিক্ষার্থী (Student)</option>
                  <option value="Teacher">শিক্ষক (Teacher)</option>
                </select>
                <button type="submit" disabled={lcLoading} className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">
                  {lcLoading ? 'জমা হচ্ছে...' : 'অনুমোদনের জন্য আবেদন পাঠান'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-4"
        >
          <div className="w-full max-w-2xl flex justify-end gap-2 mb-3">
            <a
              href={previewImage}
              download="edunexus-image.jpg"
              onClick={(e) => e.stopPropagation()}
              className="bg-indigo-600 text-white text-xs font-bold px-3 py-1.5 rounded-full"
            >
              ডাউনলোড
            </a>
            <button
              onClick={() => setPreviewImage(null)}
              className="bg-rose-600 text-white p-1.5 rounded-full"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <img
            src={previewImage}
            alt="Full View"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[82vh] max-w-full rounded-2xl object-contain bg-white shadow-2xl"
          />
        </div>
      )}
            {seenListModal && (
        <div
          onClick={() => setSeenListModal(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-xs rounded-2xl border p-4 shadow-2xl space-y-3 ${cardBg}`}
          >
            <div className="flex items-center justify-between border-b border-slate-700/40 pb-2">
              <h3 className="text-sm font-bold text-indigo-400">
                👁️ {seenListModal.title} ({seenListModal.list.length} জন)
              </h3>
              <button onClick={() => setSeenListModal(null)} className="text-slate-400 hover:text-rose-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            {seenListModal.list.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-3">এখনো কেউ সিন করেনি।</p>
            ) : (
              <div className="max-h-56 overflow-y-auto space-y-1.5">
                {seenListModal.list.map((person, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-xs px-2.5 py-1.5 rounded-xl bg-slate-800/40">
                    <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                    <span className="font-medium">{person}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
            

      {/* === নতুন স্কুল যুক্ত করার পপ-আপ মডাল (কেবল Host এবং Teacher-এর জন্য) === */}
      {canManageSchools && showAddSchoolModal && (
        <div
          onClick={() => setShowAddSchoolModal(false)}
          className="fixed inset-0 z-[999] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-slate-900 border border-amber-500/40 p-5 shadow-2xl space-y-4 text-white"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <h3 className="text-sm font-extrabold text-amber-400">
                🏫 নতুন স্কুল যোগ করুন ({userProfile?.role === 'host' ? 'Host' : 'Teacher'})
              </h3>
              <button
                type="button"
                onClick={() => setShowAddSchoolModal(false)}
                className="text-slate-400 hover:text-rose-400 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddAndSelectSchool} className="space-y-3">
              <div>
                <label className="text-[11px] text-slate-300 font-semibold block mb-1">
                  স্কুলের নাম *
                </label>
                <input
                  type="text"
                  required
                  placeholder="যেমন: Brahmanbaria Govt. High School"
                  value={newSchoolName}
                  onChange={(e) => setNewSchoolName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-300 font-semibold block mb-1">
                  ঠিকানা / শাখা (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  placeholder="যেমন: সদর, ব্রাহ্মণবাড়িয়া"
                  value={newSchoolAddress}
                  onChange={(e) => setNewSchoolAddress(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddSchoolModal(false)}
                  className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold"
                >
                  যুক্ত করুন ও সিলেক্ট করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* প্রিমিয়াম গ্লাসমরফিজম হেডার */}
            <header className="sticky top-0 z-30 px-2.5 pt-2 pb-1">
  <div
    className={`max-w-3xl mx-auto rounded-2xl border backdrop-blur-2xl px-2.5 sm:px-3.5 py-2 shadow-lg transition-all duration-300 ${
      darkMode
        ? 'bg-[#0F172A]/85 border-slate-700/60 shadow-black/40 text-slate-100'
        : 'bg-white/90 border-slate-200/90 shadow-slate-300/40 text-slate-900'
    }`}
  >
    <div className="flex items-center justify-between gap-2 w-full">
      {/* বাম পাশ: গ্লোয়িং লোগো, ব্র্যান্ড নাম ও XP */}
      <div className="flex items-center gap-2 min-w-0">
        <div className="relative shrink-0 p-[1.5px] rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-500 to-cyan-400 shadow-sm">
          <img
            src="/IMG_20261215_201328.jpg"
            alt="Language Classroom"
            className="w-8 h-7 sm:w-9 sm:h-8 rounded-[10px] object-contain bg-white p-0.5 block"
          />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h1
              className={`font-extrabold text-[12px] sm:text-sm tracking-tight leading-none truncate bg-clip-text text-transparent ${
                darkMode
                  ? 'bg-gradient-to-r from-white via-blue-100 to-cyan-300'
                  : 'bg-gradient-to-r from-slate-900 via-blue-800 to-indigo-600'
              }`}
            >
              Language Classroom
            </h1>
            {user && <span className="shrink-0 scale-90 origin-left">{roleBadge()}</span>}
          </div>

          <div className="flex items-center gap-1.5 mt-1">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-[1px] rounded-md bg-blue-500/15 text-blue-400 border border-blue-500/20 leading-tight">
              <Sparkles className="w-2.5 h-2.5" />
              {xp} XP
            </span>
            <span className="hidden xs:inline text-[9px] text-slate-400 font-medium truncate">
              Smart Learning
            </span>
          </div>
        </div>
      </div>

      {/* ডান পাশ: অ্যাকশন বাটন ও প্রোফাইল পিল */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        {/* নোটিফিকেশন বেল */}
        <button
          onClick={handleEnableNotifications}
          title="Notifications"
          className={`relative p-1.5 sm:p-2 rounded-xl border transition-all active:scale-95 ${
            notifPermission === 'granted'
              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
              : darkMode
              ? 'bg-slate-800/80 border-slate-700/80 text-slate-300 hover:bg-slate-700'
              : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
          }`}
        >
          {notifPermission === 'granted' ? (
            <BellRing className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          ) : (
            <Bell className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          )}
          {unreadNoticeCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-[#0F172A] animate-pulse" />
          )}
        </button>

        {/* স্টাডি টাইমার (বড় স্ক্রিনে দেখাবে) */}
        <div
          title="Study Timer"
          className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-mono ${
            darkMode
              ? 'bg-slate-800/70 border-slate-700/70 text-slate-200'
              : 'bg-slate-100 border-slate-200 text-slate-700'
          }`}
        >
          <Clock className="w-3 h-3 text-blue-400" />
          <span>{formatTime(timerSeconds)}</span>
          <button
            onClick={() => setTimerRunning(!timerRunning)}
            className="text-blue-400 hover:text-blue-300 transition"
          >
            {timerRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          </button>
          <button
            onClick={() => {
              setTimerRunning(false);
              setTimerSeconds(25 * 60);
            }}
            className="text-slate-400 hover:text-slate-200 transition"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>

        {/* ডার্ক / লাইট মোড */}
        <button
          onClick={() => setDarkMode(!darkMode)}
          title="Toggle Theme"
          className={`p-1.5 sm:p-2 rounded-xl border transition-all active:scale-95 ${
            darkMode
              ? 'bg-amber-500/10 border-amber-500/25 text-amber-400 hover:bg-amber-500/20'
              : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
          }`}
        >
          {darkMode ? (
            <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          ) : (
            <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          )}
        </button>

        {/* প্রোফাইল ও Logout পিল */}
        {!authLoading &&
          (user ? (
            <div
              className={`flex items-center gap-1 pl-0.5 pr-1 py-0.5 rounded-xl border transition-all ${
                darkMode
                  ? 'bg-slate-800/80 border-slate-700/80'
                  : 'bg-slate-100 border-slate-200'
              }`}
            >
              <img
                src={
                  userProfile?.photoURL ||
                  user.photoURL ||
                  '/IMG_be86c95a-41a7-45b3-b543-6e15af4e1fe8.jpg'
                }
                alt="User"
                className="w-6 h-6 sm:w-7 sm:h-7 rounded-[9px] object-cover ring-1 ring-blue-500/40 shrink-0"
              />
              <button
                onClick={handleLogout}
                title="Sign Out"
                className="p-1 rounded-lg text-rose-400 hover:bg-rose-500/15 hover:text-rose-300 transition active:scale-90"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={handleGoogleSignIn}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 shadow-md shadow-blue-600/25 transition active:scale-95 shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          ))}
      </div>
    </div>
  </div>
</header>

    <main className="flex-1 max-w-3xl w-full mx-auto p-3 pb-24 flex flex-col">
      {/* ট্যাব ১: AI STUDIO */}
                {activeTab === 'tutor' && (
          <div className="flex-1 flex flex-col">
            <div className="flex items-center justify-between mb-2.5 px-0.5 gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-500 flex items-center gap-1.5">
                <Brain className="w-3.5 h-3.5" /> AI Studio
              </span>
              <div className="flex items-center gap-1.5">
                <div className="relative">
  {/* কাস্টম গ্লাস ড্রপডাউন বাটন */}
  <button
    type="button"
    onClick={() => setIsTutorModeOpen(!isTutorModeOpen)}
    className="flex items-center justify-between gap-2 px-3 py-1.5 min-w-[165px] rounded-xl bg-slate-900/75 backdrop-blur-md border border-white/15 text-xs font-medium text-white shadow-inner active:scale-[0.98] transition-all"
  >
    <span className="truncate">
      {tutorModeOptions.find((m) => m.value === tutorMode)?.icon}{' '}
      {tutorModeOptions.find((m) => m.value === tutorMode)?.label || tutorMode}
    </span>
    <span className={`text-[10px] text-slate-400 transition-transform duration-200 ${isTutorModeOpen ? 'rotate-180' : ''}`}>
      ▼
    </span>
  </button>

  {/* কাস্টম ফ্রস্টেড-গ্লাস মেনু পপআপ */}
  {isTutorModeOpen && (
    <>
      <div
        className="fixed inset-0 z-40"
        onClick={() => setIsTutorModeOpen(false)}
      />
      <div className="absolute right-0 mt-2 w-64 z-50 rounded-2xl bg-[#0f172a]/95 backdrop-blur-xl border border-white/15 shadow-2xl shadow-black/60 p-1.5 space-y-1 origin-top-right">
        {tutorModeOptions.map((mode) => {
          const isActive = tutorMode === mode.value;
          return (
            <button
              key={mode.value}
              type="button"
              onClick={() => {
                setTutorMode(mode.value);
                setIsTutorModeOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs transition-all ${
                isActive
                  ? 'bg-indigo-500/20 text-indigo-200 border border-indigo-400/30 font-semibold'
                  : 'text-slate-200 hover:bg-white/10 active:bg-white/15 border border-transparent'
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                <span>{mode.icon}</span>
                <span className="truncate">{mode.label}</span>
              </span>
              {isActive && <span className="text-indigo-400 font-bold">✓</span>}
            </button>
          );
        })}
      </div>
    </>
  )}
</div>
                <button onClick={handleClearChat} className={`p-1.5 rounded-lg border text-slate-400 hover:text-rose-500 transition ${cardBg}`} title="Clear Chat">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

         <div className={`relative flex-1 rounded-2xl p-3.5 overflow-y-auto flex flex-col-reverse gap-3.5 min-h-[58vh] max-h-[64vh] ${darkMode ? `gemini-chat-area ${isTyping ? 'aurora-typing' : ''}` : 'bg-slate-50 border border-slate-200'}`}>
           {isTyping && (
                <div className="relative w-full max-w-[300px] sm:max-w-sm rounded-2xl rounded-bl-sm p-[1.5px] ai-aurora-border shadow-[0_12px_40px_rgba(39,209,143,0.18)]">
  <div className="rounded-[14.5px] rounded-bl-sm bg-[#090d14]/95 backdrop-blur-2xl p-4 space-y-3.5 overflow-hidden">
    
    {/* ওপরের অংশ: ডুয়াল-অরবিট নিউরাল কোর + অটো-চেঞ্জিং স্ট্যাটাস */}
    <div className="flex items-center gap-3.5">
      <div className="relative flex h-11 w-11 shrink-0 items-center justify-center">
        <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#27d18f] border-r-cyan-400 ai-orbit-outer"></div>
        <div className="absolute inset-1.5 rounded-full border-2 border-transparent border-b-violet-400 border-l-blue-400 ai-orbit-inner"></div>
        <div className="h-3.5 w-3.5 rounded-full bg-gradient-to-tr from-[#27d18f] to-cyan-300 animate-pulse shadow-[0_0_16px_#27d18f]"></div>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-extrabold uppercase tracking-wider bg-gradient-to-r from-[#27d18f] via-cyan-300 to-violet-400 bg-clip-text text-transparent">
            Language Classroom
          </span>
          <span className="inline-flex h-1.5 w-1.5 rounded-full bg-[#27d18f] animate-ping"></span>
        </div>
        <p className="text-[11px] font-medium text-slate-200 mt-0.5 ai-status-text"></p>
      </div>
    </div>

    {/* মাঝখানের অংশ: ৭-বারের প্রিমিয়াম ইকুয়ালাইজার ওয়েভ */}
    <div className="flex items-center justify-between rounded-xl bg-white/[0.03] border border-white/5 px-3 py-2">
      <span className="text-[10px] font-semibold tracking-wide text-slate-400">থিংকিং ওয়েভ</span>
      <div className="flex items-center gap-1 h-5">
        <span className="w-1 h-full rounded-full bg-[#27d18f] ai-wave-1 origin-center"></span>
        <span className="w-1 h-full rounded-full bg-emerald-400 ai-wave-2 origin-center"></span>
        <span className="w-1 h-full rounded-full bg-cyan-400 ai-wave-3 origin-center"></span>
        <span className="w-1 h-full rounded-full bg-blue-400 ai-wave-4 origin-center"></span>
        <span className="w-1 h-full rounded-full bg-violet-400 ai-wave-5 origin-center"></span>
        <span className="w-1 h-full rounded-full bg-cyan-400 ai-wave-6 origin-center"></span>
        <span className="w-1 h-full rounded-full bg-[#27d18f] ai-wave-7 origin-center"></span>
      </div>
    </div>

    {/* নিচের অংশ: লেজার স্ক্যান প্রগ্রেস বার */}
    <div className="relative h-1 w-full rounded-full bg-white/10 overflow-hidden">
      <div className="absolute inset-y-0 w-1/2 rounded-full bg-gradient-to-r from-transparent via-[#27d18f] to-cyan-300 ai-laser-bar shadow-[0_0_12px_#27d18f]"></div>
    </div>

  </div>
</div>

              )}
  {messages.slice().reverse().map((msg) => (

    <div key={msg.id} className={`relative z-10 flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
  msg.sender === 'user'
    ? 'gemini-msg-user text-white rounded-br-sm'
    : darkMode
      ? 'gemini-msg-ai text-slate-100 rounded-bl-sm'
      : 'bg-slate-100 border border-slate-200 text-slate-800 rounded-bl-sm'
}`}>
                    {(msg.images?.length > 0 ? msg.images : msg.image ? [msg.image] : []).map((src, i) => (
                      <img key={i} src={src} alt="Uploaded" onClick={() => setPreviewImage(src)} className="max-h-48 rounded-xl mb-2 cursor-pointer border border-white/10" />
                    ))}
                    {msg.text}
                    {msg.sender === 'ai' && (
                      <div className={`mt-2.5 flex items-center gap-3 pt-2 border-t ${darkMode ? 'border-slate-700/60' : 'border-slate-200'}`}>
                        <button onClick={() => handleSpeakText(msg.text)} className="flex items-center gap-1 text-[11px] font-medium text-blue-500 hover:text-blue-400 transition">
                          <Volume2 className="w-3.5 h-3.5" /> শুনুন
                        </button>
                        <button onClick={() => handleSaveAnswer(tutorMode, msg.text)} className="flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-amber-500 transition">
                          <Bookmark className="w-3.5 h-3.5" /> Save Note
                        </button>
                      </div>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1 px-1">{msg.time}</span>
                </div>
              ))}
              
            </div>

            {tutorImages.length > 0 && (
              <div className="mt-2 flex items-center gap-2 bg-blue-500/10 border border-blue-500/20 p-2 rounded-xl overflow-x-auto">
                {tutorImages.map((imgSrc, idx) => (
                  <div key={idx} className="relative shrink-0">
                    <img src={imgSrc} alt="Preview" className="w-12 h-12 rounded-lg object-cover bg-white" />
                    <button type="button" onClick={() => setTutorImages((prev) => prev.filter((_, i) => i !== idx))} className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white rounded-full p-0.5"><X className="w-3 h-3" /></button>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-2 flex items-center gap-1.5 overflow-x-auto pb-1">
              {[
                "এই অধ্যায়ের শর্ট নোট দাও",
                "গুরুত্বপূর্ণ সূত্রগুলো ব্যাখ্যা করো",
                "ইংরেজি গ্রামার ও অনুবাদ শেখাও",
                "৫টি MCQ কুইজ ধরো"
              ].map((chip, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setInputMsg(chip)}
                  className={`shrink-0 text-[11px] font-medium px-3 py-1.5 rounded-full border transition ${
                    darkMode
                      ? 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-blue-500/50 hover:text-blue-400'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-blue-500 hover:text-blue-600'
                  }`}
                >
                  {chip}
                </button>
              ))}
            </div>

            <form onSubmit={handleSendMessage} className="mt-2.5 flex gap-1.5 items-center">
              <label className={`p-3 rounded-xl border cursor-pointer hover:border-blue-500 transition ${cardBg}`} title="খাতার ছবি তুলুন">
                <Camera className="w-5 h-5 text-blue-500" />
                <input type="file" accept="image/*" multiple onChange={handleTutorImageUpload} className="hidden" />
              </label>
              <button type="button" onClick={handleVoiceInput} className={`p-3 rounded-xl border transition ${isListening ? 'bg-rose-600 text-white border-rose-500 animate-pulse' : `${cardBg} hover:border-emerald-500`}`}>
                <Mic className={`w-5 h-5 ${isListening ? 'text-white' : 'text-emerald-500'}`} />
              </button>
                            <textarea
                rows={1}
                value={inputMsg}
                onChange={(e) => {
                  setInputMsg(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && window.innerWidth >= 768) {
                    e.preventDefault();
                    handleSendMessage(e);
                  }
                }}
                placeholder="প্রশ্ন লিখুন বা ছবি দিন..."
                className={`flex-1 px-3.5 py-2.5 rounded-xl border text-sm outline-none focus:border-blue-500 resize-none max-h-32 leading-snug ${inputBg}`}
              />
              <button type="submit" disabled={isTyping || (!inputMsg.trim() && tutorImages.length === 0)} className="p-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white shadow-sm transition">
                <Send className="w-5 h-5" />
              </button>
            </form>
          </div>
        )}
        {/* ট্যাব ২: CLASSROOM */}
      
                {activeTab === 'classroom' && (
            !isTeacherOrHost && !isEmailApproved && !approvalChecking ? (
              <div className="max-w-md mx-auto my-8 p-6 rounded-2xl bg-slate-900 border border-slate-700 text-center space-y-3 shadow-lg">
                <div className="w-12 h-12 mx-auto rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-2xl">
                  🔒
                </div>
                <h3 className="text-base font-bold text-white">
                  Classroom ট্যাবটি লক করা আছে
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  আপনার ইমেইল (<span className="text-indigo-300 font-semibold">{user?.email || 'লগইন করা হয়নি'}</span>) এখনো অ্যাপ্রুভ করা হয়নি। একবার অ্যাডমিন আপনার ইমেইল অ্যাপ্রুভ করে দিলে Classroom ট্যাবটি স্বয়ংক্রিয়ভাবে আনলক হয়ে যাবে।
                </p>
              </div>
            ) : (

          <div className="space-y-3">
            <div className={`p-3 rounded-2xl border space-y-2.5 ${cardBg}`}>
              <div className="flex items-center justify-between gap-2">
                <select value={selectedGroupId} onChange={(e) => setSelectedGroupId(e.target.value)} className={`flex-1 text-xs font-bold px-3 py-2 rounded-xl border outline-none ${inputBg}`}>
                  <option value="global">🌐 কমন স্টুডেন্ট কমিউনিটি (সবার জন্য)</option>
                  {myAccessibleGroups.map(g => <option key={g.id} value={g.id}>📚 {g.name} ({g.teacherName}) — কোড: {g.inviteCode}</option>)}
                </select>
                                <div className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowActiveList((prev) => !prev)}
                    className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-xs font-semibold text-emerald-300 transition whitespace-nowrap"
                  >
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    {activeUsers.length} Active
                  </button>

                  {showActiveList && (
                    <div className="absolute top-10 right-0 z-50 w-44 p-2 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl space-y-1">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-1 mb-1">
                        <span className="text-[10px] font-bold text-emerald-400">
                          এখন অনলাইনে ({activeUsers.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowActiveList(false)}
                          className="text-[10px] text-slate-400 hover:text-white"
                        >
                          ✕
                        </button>
                      </div>
                      {activeUsers.length === 0 ? (
                        <p className="text-[10px] text-slate-400">এখন কেউ অনলাইনে নেই</p>
                      ) : (
                        <div className="max-h-32 overflow-y-auto space-y-1">
                          {activeUsers.map((u, i) => (
                            <div key={i} className="flex items-center gap-1.5 text-[11px] text-slate-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                              <span className="truncate">{u.name}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

              </div>
{isTeacherOrHost && selectedGroupId && selectedGroupId !== 'global' && (() => {
  const activeGroupObj = myAccessibleGroups.find((g) => g.id === selectedGroupId);
  if (!activeGroupObj) return null;
  return (
    <button
      type="button"
      onClick={() => {
        setGroupToDelete(activeGroupObj);
        setDeleteGroupConfirmCode('');
      }}
      className="w-full py-1.5 rounded-xl bg-rose-600/15 hover:bg-rose-600/25 border border-rose-500/40 text-rose-400 text-[11px] font-bold flex items-center justify-center gap-1.5 transition"
    >
      🗑️ এই গ্রুপটি ডিলিট করুন ({activeGroupObj.inviteCode})
    </button>
  );
})()}
              

              {user && (
                <form onSubmit={handleJoinGroupByCode} className="flex gap-2">
                  <input type="text" value={joinCodeInput} onChange={(e) => setJoinCodeInput(e.target.value)} placeholder="টিচারের গ্রুপ কোড দিয়ে জয়েন করুন..." className={`flex-1 rounded-xl border px-3 py-1.5 text-xs outline-none ${inputBg}`} />
                  <button type="submit" className="bg-indigo-600 text-white px-3 py-1.5 rounded-xl text-xs font-bold">Join</button>
                </form>
              )}

            <div className="grid grid-rows-2 grid-flow-col auto-cols-max overflow-x-auto gap-1.5 pt-1 pb-1">
                {[
                  { id: 'chat', label: 'Peer Help ও ডাউট', icon: MessageSquare },
                  { id: 'notices', label: `নোটিশ ও Poll (${notices.length + polls.length})`, icon: Bell },
                  { id: 'routine', label: 'রুটিন', icon: Calendar },
                  { id: 'library', label: 'লাইব্রেরি', icon: FolderOpen },
                  { id: 'homework', label: `হোমওয়ার্ক (${homeworks.length})`, icon: FileCheck },
                  { id: 'attendance', label: 'উপস্থিতি', icon: ClipboardCheck },
                  { id: 'exams', label: 'পরীক্ষা', icon: Award },
                  { id: 'result_entry', label: 'মার্কশিট', icon: FileCheck },

                  { id: 'classes', label: 'ভিডিও', icon: Video },
                  { id: 'leaderboard', label: 'র‍্যাংকিং', icon: Medal },
                  ...(isTeacherOrHost ? [{ id: 'manage', label: isHost ? 'Host কন্ট্রোল' : 'গ্রুপ তৈরি', icon: Shield }] : [])
                ].map(st => {
                  const Icon = st.icon;
                  return (
                                 <button
                key={st.id}
                onClick={() => {
                  if (st.id === 'result_entry') {
                    setShowResultModal(true);
                    return;
                  }
                  setGroupSubTab(st.id);
                  if (st.id === 'notices') setUnreadNoticeCount(0);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                  groupSubTab === st.id
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-800/60 text-slate-300 hover:bg-slate-700'
                }`}
              >

                      <Icon className="w-3.5 h-3.5" /><span>{st.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {groupSubTab === 'chat' && (
              <div className="flex flex-col">
                {pinnedMessages.length > 0 && (
                  <div className="mb-2 p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-xs flex items-center gap-2">
                    <Pin className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="truncate flex-1 font-medium text-amber-200">পিন করা: {pinnedMessages[pinnedMessages.length - 1].text}</span>
                  </div>
                )}

                                <div className={`rounded-2xl border p-3 overflow-y-auto space-y-3 min-h-[43vh] max-h-[46vh] ${cardBg}`}>
                  {groupMsgs.length === 0 ? <p className="text-center text-xs text-slate-400 py-14">Peer-to-Peer Help বা Anonymous Doubt পোস্ট করুন।</p> : groupMsgs.map((m) => {
                  const isMe = (lcUser && m.uid === lcUser.id) || (user && m.uid === user.uid);
                    return (
                      <div key={m.id} onClick={() => handleMarkMessageSeen(m)} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                        <div className="flex items-center gap-1.5 mb-0.5 px-1">
                          {m.userPhoto && (
  <img
    src={m.userPhoto}
    alt=""
    onClick={(e) => {
      e.stopPropagation();
    setSelectedProfile({ uid: m.uid || '', name: m.userName || m.username || 'Student', photoURL: m.userPhoto || '' });

    }}
    className="w-4 h-4 rounded-full object-cover cursor-pointer"
  />
)}
<span
  onClick={(e) => {
    e.stopPropagation();
  setSelectedProfile({ uid: m.uid || '', name: m.userName || m.username || 'Student', photoURL: m.userPhoto || '' });
  }}
  className="text-[11px] font-semibold text-indigo-400 cursor-pointer hover:underline"
>
{m.userName || m.username}
</span>

                          {m.senderRole === 'host' && <span className="text-[9px] bg-amber-400 text-black px-1.5 rounded font-bold">HOST</span>}
                          {m.senderRole === 'teacher' && <span className="text-[9px] bg-emerald-400 text-black px-1.5 rounded font-bold">TEACHER</span>}
                          <button onClick={() => setReplyToMsg(m)} className="text-slate-400 hover:text-indigo-400 ml-1"><Reply className="w-3 h-3" /></button>
                          {isTeacherOrHost && (<><button onClick={() => handleTogglePinMsg(m)} className="text-amber-400"><Pin className="w-3 h-3" /></button></>)}
                          {(currentRole === 'host' || m.uid === user?.uid || (currentRole === 'teacher' && (m.senderRole || 'student') === 'student')) && (
                            <button onClick={(e) => { e.stopPropagation(); handleUniversalDelete('group_messages', m); }} className="text-rose-400 hover:text-rose-300 ml-1" title="মুছুন">
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                        <div className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-sm ${isMe ? 'bg-emerald-600 text-white rounded-br-sm' : `${cardBg} border rounded-bl-sm`}`}>
                          {m.replyTo && <div className="text-[11px] bg-black/20 border-l-2 border-amber-400 px-2 py-1 rounded mb-1.5 text-slate-300">↩️ <b>{m.replyTo.name}:</b> {m.replyTo.text}</div>}
                          {(m.images?.length > 0 ? m.images : m.imageUrl ? [m.imageUrl] : []).map((src, i) => <img key={i} src={src} onClick={() => setPreviewImage(src)} alt="" className="max-h-44 rounded-xl mb-1.5 cursor-pointer" />)}
                          {m.text && <p className="whitespace-pre-wrap">{m.text}</p>}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 px-1">
                          <span className="text-[10px] text-slate-400">{m.timeStr}</span>
                          <div className="relative flex items-center gap-1.5 flex-wrap">
  {(() => {
    const myId = lcUser?.id || user?.uid;
    const isLikedByMe = myId && (m.likes || []).includes(myId);
    return (
      <button
        type="button"
                onClick={() => {
          if (isLongPressRef.current) {
            isLongPressRef.current = false;
            return;
          }
          handleLikeMsg(m);
        }}
        onTouchStart={() => {
          isLongPressRef.current = false;
          longPressTimerRef.current = setTimeout(() => {
            isLongPressRef.current = true;
            setReactionPickerMsgId(m.id);
          }, 450);
        }}
        onTouchEnd={() => clearTimeout(longPressTimerRef.current)}
        onTouchMove={() => clearTimeout(longPressTimerRef.current)}
        onMouseDown={() => {
          isLongPressRef.current = false;
          longPressTimerRef.current = setTimeout(() => {
            isLongPressRef.current = true;
            setReactionPickerMsgId(m.id);
          }, 450);
        }}
        onMouseUp={() => clearTimeout(longPressTimerRef.current)}
        onMouseLeave={() => clearTimeout(longPressTimerRef.current)}

        onContextMenu={(e) => {
          e.preventDefault();
          setReactionPickerMsgId(m.id);
        }}
        className={`text-[11px] flex items-center gap-1 font-medium transition-colors select-none ${
          isLikedByMe ? 'text-sky-400 font-bold' : 'text-slate-400 hover:text-sky-300'
        }`}
      >
        {isLikedByMe ? '👍' : '👍'} Like {(m.likes || []).length}
      </button>
    );
  })()}

  {/* দেওয়া ইমোজি রিঅ্যাকশনগুলো দেখানো */}
  {m.reactions &&
    Object.entries(m.reactions).map(([emoji, users]) => {
      if (!Array.isArray(users) || users.length === 0) return null;
      const myId = lcUser?.id || user?.uid;
      const reacted = myId && users.includes(myId);
      return (
        <button
          key={emoji}
          type="button"
          onClick={() => handleToggleReaction(m, emoji)}
          className={`px-1.5 py-0.5 rounded-full text-[10px] border transition flex items-center gap-0.5 ${
            reacted
              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200 font-semibold'
              : 'bg-slate-800/80 border-slate-700 text-slate-300'
          }`}
        >
          <span>{emoji}</span>
          <span>{users.length}</span>
        </button>
      );
    })}

  {/* Long-Press করলে এই ইমোজি বারটি ভাসবে */}
  {reactionPickerMsgId === m.id && (
    <div className="absolute bottom-7 left-0 z-40 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700 shadow-2xl">
      {REACTION_EMOJIS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={() => handleToggleReaction(m, emoji)}
          className="text-base hover:scale-125 transition-transform px-0.5"
        >
          {emoji}
        </button>
      ))}
      <button
        type="button"
        onClick={() => setReactionPickerMsgId(null)}
        className="text-[10px] text-slate-400 hover:text-white pl-1"
      >
        ✕
      </button>
    </div>
  )}
</div>


                          <button onClick={(e) => { e.stopPropagation(); setSeenListModal({ title: 'মেসেজ সিন করেছেন', list: m.seenBy || [] }); }} className="text-[10px] text-slate-400 hover:text-indigo-400 underline decoration-dotted flex items-center gap-0.5">
                            <Eye className="w-3 h-3" /> {(m.seenBy || []).length}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={commEndRef} />
                </div>
                <div className="mt-2 flex items-center justify-between px-1">
                  <button
                    type="button"
                    onClick={() => setIsAnonymousMsg(!isAnonymousMsg)}
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 ${isAnonymousMsg ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-slate-800/40 text-slate-400'}`}
                  >
                    {isAnonymousMsg ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    {isAnonymousMsg ? 'Anonymous Doubt চালু (নাম গোপন)' : 'Anonymous Doubt মোড'}
                  </button>
                    {replyToMsg && (
                    <button onClick={() => setReplyToMsg(null)} className="text-[11px] text-rose-400 flex items-center gap-1">
                      রিপ্লাই বাতিল <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
{typingUsers.length > 0 && (
  <div className="flex items-center gap-1.5 px-3 py-1 text-[11px] text-emerald-300 bg-slate-900/60 rounded-lg mb-1">
    <span className="flex gap-0.5 items-center">
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce" />
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce [animation-delay:0.15s]" />
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce [animation-delay:0.3s]" />
    </span>
    <span className="truncate">
      {typingUsers.map((u) => u.name).join(', ')} লিখছেন...
    </span>
  </div>
)}

                <form onSubmit={handleSendGroupMsg} className="mt-2 flex gap-2 items-center">
                  <label className={`p-3 rounded-xl border cursor-pointer ${cardBg}`}><ImageIcon className="w-5 h-5 text-emerald-400" /><input type="file" accept="image/*" multiple onChange={handleCommImageSelect} className="hidden" /></label>
                                <textarea
                rows={1}
                value={commInput}
                                onChange={(e) => {
                  setCommInput(e.target.value);
                  handlePingTyping();
                  e.target.style.height = 'auto';
                  e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
                }}

                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && window.innerWidth >= 768) {
                    e.preventDefault();
                    handleSendGroupMsg(e);
                  }
                }}
                placeholder={isAnonymousMsg ? "নাম গোপন রেখে ডাউট লিখুন..." : "ডাউট বা সহপাঠীর সাহায্য লিখুন..."}
                className={`flex-1 px-3.5 py-2.5 rounded-xl border text-sm outline-none focus:border-emerald-500 resize-none max-h-32 leading-snug ${inputBg}`}
              />
                  <button type="submit" disabled={sendingComm} className="bg-emerald-600 text-white p-3 rounded-xl"><Send className="w-5 h-5" /></button>
                </form>
              </div>
            )}

            {groupSubTab === 'notices' && (
              <div className="space-y-3">
                {isTeacherOrHost && (
                  <>
                    <form onSubmit={handlePostNotice} className={`p-4 rounded-2xl border space-y-2 ${cardBg}`}>
                      <h3 className="text-sm font-bold text-amber-400 flex items-center gap-1.5"><Bell className="w-4 h-4" /> নোটিশ প্রকাশ করুন</h3>
                      <input type="text" value={noticeTitle} onChange={(e) => setNoticeTitle(e.target.value)} placeholder="নোটিশের শিরোনাম" className={`w-full rounded-xl border px-3 py-2 text-xs ${inputBg}`} />
                      <textarea rows="2" value={noticeBody} onChange={(e) => setNoticeBody(e.target.value)} placeholder="বিস্তারিত নোটিশ..." className={`w-full rounded-xl border px-3 py-2 text-xs ${inputBg}`} />
                      <button type="submit" className="bg-amber-500 text-slate-950 font-bold text-xs px-4 py-2 rounded-xl">নোটিশ পাঠান</button>
                    </form>
                    <form onSubmit={handleCreatePoll} className={`p-4 rounded-2xl border space-y-2 ${cardBg}`}>
                      <h3 className="text-sm font-bold text-indigo-400 flex items-center gap-1.5"><BarChart2 className="w-4 h-4" /> Live Poll তৈরি করুন</h3>
                      <input type="text" value={pollQuestion} onChange={(e) => setPollQuestion(e.target.value)} placeholder="পোলের প্রশ্ন" className={`w-full rounded-xl border px-3 py-2 text-xs ${inputBg}`} />
                              <div className="grid grid-cols-2 gap-2">
                        <input type="text" value={pollOpt1} onChange={(e) => setPollOpt1(e.target.value)} placeholder="অপশন ১" className={`rounded-xl border px-3 py-2 text-xs ${inputBg}`} />
                        <input type="text" value={pollOpt2} onChange={(e) => setPollOpt2(e.target.value)} placeholder="অপশন ২" className={`rounded-xl border px-3 py-2 text-xs ${inputBg}`} />
                      </div>
                      <button type="submit" className="bg-indigo-600 text-white font-bold text-xs px-4 py-2 rounded-xl">পোল প্রকাশ করুন</button>
                    </form>
                  </>
                )}

                {polls.map(p => (
                  <div key={p.id} className={`p-4 rounded-2xl border space-y-2 ${cardBg}`}>
                    <div className="flex justify-between"><h4 className="font-bold text-sm text-indigo-300">📊 {p.question}</h4>{isTeacherOrHost && <button onClick={() => deleteDoc(doc(db, 'group_polls', p.id))} className="text-rose-400"><Trash2 className="w-3.5 h-3.5" /></button>}</div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <button onClick={() => handleVotePoll(p, 1)} className="p-2.5 rounded-xl bg-indigo-600/20 border border-indigo-500/40 flex justify-between font-bold"><span>{p.opt1}</span><span>{(p.votes1 || []).length} ভোট</span></button>
                      <button onClick={() => handleVotePoll(p, 2)} className="p-2.5 rounded-xl bg-emerald-600/20 border border-emerald-500/40 flex justify-between font-bold"><span>{p.opt2}</span><span>{(p.votes2 || []).length} ভোট</span></button>
                    </div>
                    <div className="flex justify-end pt-1"><button onClick={() => setSeenListModal({ title: 'পোল সিন / ভোট দিয়েছেন', list: p.seenBy || Object.keys(p.voters || {}) })} className="text-[10px] text-slate-400 underline decoration-dotted hover:text-indigo-400">👁️ Seen: {(p.seenBy || Object.keys(p.voters || {})).length} জন</button></div>
                  </div>
                ))}

                {notices.map(n => (
                    <div key={n.id} onClick={() => handleMarkNoticeSeen(n)} className={`p-4 rounded-2xl border space-y-1 ${cardBg}`}>
                    <div className="flex justify-between"><h4 className="font-bold text-sm text-amber-300">🔔 {n.title}</h4>{isTeacherOrHost && <button onClick={() => deleteDoc(doc(db, 'group_notices', n.id))} className="text-rose-400"><Trash2 className="w-3.5 h-3.5" /></button>}</div>
                    <p className="text-xs whitespace-pre-wrap">{n.body}</p>
                    <div className="flex justify-between items-center text-[10px] text-slate-400 pt-1">
                      <span>প্রকাশক: {n.authorName} • {n.dateStr}</span>
                      <button onClick={() => setSeenListModal({ title: 'নোটিশ সিন করেছেন', list: n.seenBy || [] })} className="underline decoration-dotted hover:text-indigo-400">👁️ Seen: {(n.seenBy || []).length} জন</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {groupSubTab === 'routine' && (
              <div className="space-y-3">
                {isTeacherOrHost && (
                  <form onSubmit={handleAddRoutine} className={`p-4 rounded-2xl border space-y-2 ${cardBg}`}>
                    <h3 className="text-sm font-bold text-indigo-400">নতুন ক্লাস রুটিন</h3>
                    <div className="grid grid-cols-2 gap-2">
                      <select value={routineForm.day} onChange={(e) => setRoutineForm({ ...routineForm, day: e.target.value })} className={`rounded-xl border px-3 py-2 text-xs ${inputBg}`}>
                        {['শনিবার', 'রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার'].map(d => <option key={d} value={d}>{d}</option>)}
                      </select>
                      <input type="text" value={routineForm.time} onChange={(e) => setRoutineForm({ ...routineForm, time: e.target.value })} placeholder="সময় (রাত ৮:০০)" className={`rounded-xl border px-3 py-2 text-xs ${inputBg}`} />
                    </div>
                    <input type="text" value={routineForm.subject} onChange={(e) => setRoutineForm({ ...routineForm, subject: e.target.value })} placeholder="বিষয়" className={`w-full rounded-xl border px-3 py-2 text-xs ${inputBg}`} />
                    <input type="url" value={routineForm.liveLink} onChange={(e) => setRoutineForm({ ...routineForm, liveLink: e.target.value })} placeholder="লাইভ লিংক (ঐচ্ছিক)" className={`w-full rounded-xl border px-3 py-2 text-xs ${inputBg}`} />
                    <button type="submit" className="bg-indigo-600 text-white font-bold text-xs px-4 py-2 rounded-xl">রুটিন যোগ করুন</button>
                  </form>
                )}
                {routines.map(rt => (
                  <div key={rt.id} className={`p-3.5 rounded-2xl border flex items-center justify-between gap-2 ${cardBg}`}>
                    <div><span className="text-[11px] font-bold bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded-full">{rt.day} • {rt.time}</span><h4 className="font-bold text-sm mt-1">{rt.subject}</h4></div>
                    {rt.liveLink && <a href={rt.liveLink} target="_blank" rel="noreferrer" className="bg-emerald-600 text-white text-xs font-bold px-3 py-1.5 rounded-xl">Join Live</a>}
                      {isTeacherOrHost && <button onClick={() => handleUniversalDelete('group_routines', rt)} className="p-1.5 rounded-lg bg-rose-500/15 text-rose-400"><Trash2 className="w-3.5 h-3.5" /></button>}
                  </div>
                ))}
              </div>
            )}

            {groupSubTab === 'library' && (
              <div className="space-y-3">
                {isTeacherOrHost && (
                  <form onSubmit={handleAddResource} className={`p-4 rounded-2xl border space-y-2 ${cardBg}`}>
                    <h3 className="text-sm font-bold text-sky-400">PDF ও নোট লাইব্রেরি</h3>
                    <input type="text" value={resForm.title} onChange={(e) => setResForm({ ...resForm, title: e.target.value })} placeholder="ফাইলের নাম" className={`w-full rounded-xl border px-3 py-2 text-xs ${inputBg}`} />
                    <input type="url" value={resForm.url} onChange={(e) => setResForm({ ...resForm, url: e.target.value })} placeholder="PDF / Drive লিংক" className={`w-full rounded-xl border px-3 py-2 text-xs ${inputBg}`} />
                    <button type="submit" className="bg-sky-600 text-white font-bold text-xs px-4 py-2 rounded-xl">যুক্ত করুন</button>
                  </form>
                )}
                {resources.map(res => (
                  <div key={res.id} className={`p-3.5 rounded-2xl border flex items-center justify-between ${cardBg}`}>
                      {isTeacherOrHost && <button onClick={() => handleUniversalDelete('group_resources', res)} className="p-1.5 rounded-lg bg-rose-500/15 text-rose-400"><Trash2 className="w-3.5 h-3.5" /></button>}
                    <h4 className="font-bold text-sm">{res.title}</h4>
                    <a href={res.url} target="_blank" rel="noreferrer" className="bg-sky-600 text-white text-xs font-bold px-3 py-1.5 rounded-xl">খুলুন</a>
                  </div>
                ))}
              </div>
            )}

            {groupSubTab === 'homework' && (
              <div className="space-y-3">
                {isTeacherOrHost && (
                  <form onSubmit={handleAddHomework} className={`p-4 rounded-2xl border space-y-2 ${cardBg}`}>
                    <input type="text" value={hwTitle} onChange={(e) => setHwTitle(e.target.value)} placeholder="হোমওয়ার্কের বিবরণ" className={`w-full rounded-xl border px-3 py-2 text-xs ${inputBg}`} />
                    <input type="text" value={hwDue} onChange={(e) => setHwDue(e.target.value)} placeholder="শেষ তারিখ" className={`w-full rounded-xl border px-3 py-2 text-xs ${inputBg}`} />
                                          <div className="flex flex-wrap items-center gap-2">
                        <label className="cursor-pointer px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-slate-200">
                          📷 প্রশ্ন / ছবির ফাইল দিন
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleTeacherHwImagePick(e.target.files?.[0])}
                          />
                        </label>
                        {hwTeacherImage && (
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-emerald-400 font-semibold">✅ ছবি যুক্ত হয়েছে</span>
                            <button
                              type="button"
                              onClick={() => setHwTeacherImage('')}
                              className="text-[10.5px] text-rose-400 underline"
                            >
                              বাদ দিন
                            </button>
                          </div>
                        )}
                      </div>

                    <button type="submit" className="bg-emerald-600 text-white font-bold text-xs px-4 py-2 rounded-xl">হোমওয়ার্ক দিন</button>
                  </form>
                )}
                {homeworks.map(hw => {
                  const isDone = user && (hw.completedBy || []).some(item => item.uid === user.uid);
                  return (
                    <div key={hw.id} className={`p-4 rounded-2xl border space-y-2 ${cardBg}`}>
                      <h4 className="font-bold text-sm">{hw.title}</h4>
                                            {hw.image && (
                        <img
                          src={hw.image}
                          alt="Homework"
                          onClick={() => setPreviewImage(hw.image)}
                          className="max-h-52 rounded-xl border border-slate-700 cursor-pointer object-contain bg-black/30"
                        />
                      )}
                      <button onClick={() => handleToggleHomeworkDone(hw)} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${isDone ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-200'}`}>{isDone ? '✅ সম্পন্ন' : 'জমা দিন'}</button>
                        {isTeacherOrHost && <button onClick={() => handleUniversalDelete('group_homeworks', hw)} className="p-1.5 rounded-lg bg-rose-500/15 text-rose-400"><Trash2 className="w-3.5 h-3.5" /></button>}
                                          {/* সাবমিশন ও গ্রেডিং সেকশন */}
                    <div className="mt-3 pt-3 border-t border-slate-700/70 space-y-2.5">
                      {!isTeacherOrHost && (
                        <div className="space-y-2">
                          <textarea
                            rows={2}
                            value={hwNoteMap[hw.id] || ''}
                            onChange={(e) => setHwNoteMap((prev) => ({ ...prev, [hw.id]: e.target.value }))}
                            placeholder="উত্তর লিখুন বা খাতার ছবি যুক্ত করুন..."
                            className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white outline-none focus:border-indigo-500"
                          />
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-semibold text-slate-200">
                              📷 খাতার ছবি দিন
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => handleHwImagePick(hw.id, e.target.files?.[0])}
                              />
                            </label>
                            {hwImageMap[hw.id] && (
                              <span className="text-[10.5px] text-emerald-400 font-semibold">✅ ছবি সিলেক্ট হয়েছে</span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleSubmitHomework(hw.id)}
                              className="ml-auto px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition"
                            >
                              জমা দিন
                            </button>
                          </div>
                        </div>
                      )}

                      {hwSubmissions
                        .filter((s) => s.hwId === hw.id && (isTeacherOrHost || s.studentUid === user?.uid))
                        .map((sub) => (
                          <div key={sub.id} className="p-3 rounded-xl bg-slate-900/90 border border-slate-700 space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-white">{sub.studentName}</span>
                              {sub.grade ? (
                                <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10.5px] font-bold">
                                  নম্বর: {sub.grade}
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 text-[10px] font-semibold">
                                  মূল্যায়ন বাকি
                                </span>
                              )}
                            </div>

                            {sub.note && <p className="text-[11.5px] text-slate-300 whitespace-pre-wrap">{sub.note}</p>}

                            {sub.image && (
                              <img
                                src={sub.image}
                                alt="Homework"
                                onClick={() => setPreviewImage(sub.image)}
                                className="max-h-40 rounded-lg border border-slate-700 cursor-pointer object-contain bg-black/40"
                              />
                            )}

                            {sub.feedback && (
                              <p className="text-[11px] text-indigo-300 bg-indigo-950/50 border border-indigo-800/50 rounded-lg px-2.5 py-1.5">
                                💬 শিক্ষকের মন্তব্য: {sub.feedback}
                              </p>
                            )}

                            {isTeacherOrHost && (
                              <div className="flex flex-wrap gap-2 pt-1">
                                <input
                                  type="text"
                                  placeholder="নম্বর (যেমন 8/10)"
                                  defaultValue={sub.grade || ''}
                                  onChange={(e) => setHwGradeMap((prev) => ({ ...prev, [sub.id]: e.target.value }))}
                                  className="w-28 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-600 text-[11px] text-white outline-none"
                                />
                                <input
                                  type="text"
                                  placeholder="ছোট মন্তব্য লিখুন..."
                                  defaultValue={sub.feedback || ''}
                                  onChange={(e) => setHwFeedbackMap((prev) => ({ ...prev, [sub.id]: e.target.value }))}
                                  className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-600 text-[11px] text-white outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleGradeHomework(sub.id)}
                                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
                                >
                                  সেভ
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                    </div>
                    </div>
                  );
                })}
              </div>
            )}

                                    {groupSubTab === 'attendance' && (
              <div className="space-y-3">
                {isTeacherOrHost ? (
                  <>
                                        <div className={`p-4 rounded-2xl border space-y-2.5 ${cardBg}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/40 pb-2">
                        <span className="text-sm font-bold text-emerald-400">📋 উপস্থিতি নিন</span>
                        <div className="flex items-center gap-1.5">
                          <select
                            value={attBatchFilter}
                            onChange={(e) => setAttBatchFilter(e.target.value)}
                            className={`px-2 py-1 rounded-lg border text-xs font-semibold ${inputBg}`}
                          >
                            <option value="ALL">সব ব্যাচ</option>
                            {[...new Set(lcAllMembers.filter((m) => m.role === 'Student' && m.batch).map((m) => m.batch))].map((b) => (
                              <option key={b} value={b}>{b}</option>
                            ))}
                          </select>
                          <input
                            type="date"
                            value={attDate}
                            onChange={(e) => setAttDate(e.target.value)}
                            className={`px-2 py-1 rounded-lg border text-xs ${inputBg}`}
                          />
                        </div>
                      </div>

                      {(() => {
                        const filteredStudents = lcAllMembers.filter(
                          (m) =>
                            m.role === 'Student' &&
                            m.status === 'approved' &&
                            (attBatchFilter === 'ALL' || (m.batch || 'Pending') === attBatchFilter)
                        );
                        if (filteredStudents.length === 0) {
                          return (
                            <p className="text-xs text-slate-400 text-center py-2">
                              এই ব্যাচে কোনো অনুমোদিত স্টুডেন্ট নেই।
                            </p>
                          );
                        }
                        return (
                          <div className="space-y-1.5">
                            {filteredStudents.map((st) => (
                              <div
                                key={st.id}
                                className="flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-slate-800/40"
                              >
                                <button
                                  type="button"
                                  onClick={() => setSelectedAttStudent(st)}
                                  className="text-left hover:text-blue-400 transition"
                                >
                                  <span className="font-bold text-white underline decoration-slate-600">
                                    {st.name}
                                  </span>
                                  <span className="text-[10px] text-slate-400 ml-1.5">
                                    ({st.roll || 'N/A'} • {st.batch || 'General'})
                                  </span>
                                </button>

                                <div className="flex gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setAttMap((p) => ({ ...p, [st.id]: 'উপস্থিত' }))}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                                      attMap[st.id] === 'উপস্থিত'
                                        ? 'bg-emerald-600 text-white'
                                        : 'bg-slate-700/60 text-slate-300'
                                    }`}
                                  >
                                    উপস্থিত
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setAttMap((p) => ({ ...p, [st.id]: 'অনুপস্থিত' }))}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                                      attMap[st.id] === 'অনুপস্থিত'
                                        ? 'bg-rose-600 text-white'
                                        : 'bg-slate-700/60 text-slate-300'
                                    }`}
                                  >
                                    অনুপস্থিত
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        );
                      })()}

                      <button
                        type="button"
                        onClick={async () => {
                          const targetStudents = lcAllMembers.filter(
                            (m) =>
                              m.role === 'Student' &&
                              m.status === 'approved' &&
                              (attBatchFilter === 'ALL' || (m.batch || 'Pending') === attBatchFilter)
                          );
                          const records = targetStudents.map((st) => ({
                            uid: st.id,
                            phone: st.phone || '',
                            roll: st.roll || '',
                            batch: st.batch || 'General',
                            name: st.name,
                            status: attMap[st.id] || 'অনুপস্থিত'
                          }));
                          const gId = `${selectedGroupId || 'global'}_${attBatchFilter}`;
                          const docId = `${gId}_${attDate}`;
                          await setDoc(doc(db, 'group_attendance', docId), {
                            groupId: gId,
                            batch: attBatchFilter,
                            date: attDate,
                            records,
                            clientTime: Date.now()
                          });
                          const updatedList = [
                            ...attendanceRecords.filter((r) => r.id !== docId),
                            { id: docId, date: attDate, records }
                          ];
                          await syncAutoAttendancePercentage(updatedList, targetStudents);
                          showToast('✅ উপস্থিতি সেভ হয়েছে এবং উপস্থিতির হার (%) আপডেট হয়েছে!');
                        }}
                        className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 rounded-xl text-xs transition"
                      >
                        সেভ করুন (অটো % আপডেটসহ)
                      </button>
                    </div>

                    {selectedAttStudent && (() => {
                      const history = attendanceRecords
                        .map((rec) => {
                          const found = (rec.records || []).find(
                            (r) => r.uid === selectedAttStudent.id || (selectedAttStudent.phone && r.phone === selectedAttStudent.phone)
                          );
                             return found ? { id: rec.id, date: rec.date, status: found.status } : null;
   
                        })
                        .filter(Boolean);
                      const presentCount = history.filter((h) => h.status === 'উপস্থিত').length;

                      return (
                        <div className={`p-4 rounded-2xl border border-blue-500/40 space-y-2.5 ${cardBg}`}>
                          <div className="flex items-center justify-between border-b border-slate-700/50 pb-2">
                            <div>
                              <h4 className="text-xs font-extrabold text-blue-400">
                                📊 {selectedAttStudent.name} ({selectedAttStudent.roll || 'Student'})
                              </h4>
                              <span className="text-[10px] text-slate-400">
                                মোট ক্লাস: {history.length} • উপস্থিত: {presentCount} দিন
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedAttStudent(null)}
                              className="text-xs text-slate-400 hover:text-rose-400 font-bold px-2 py-1"
                            >
                              ✕ বন্ধ করুন
                            </button>
                          </div>

                          {history.length === 0 ? (
                            <p className="text-xs text-slate-400 text-center py-2">
                              এখনো কোনো উপস্থিতির রেকর্ড পাওয়া যায়নি।
                            </p>
                          ) : (
                            <div className="space-y-1.5 max-h-48 overflow-y-auto">
                              {history.map((item, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-center justify-between text-xs px-3 py-1.5 rounded-lg bg-slate-900/60"
                                >
                                          <div className="flex items-center gap-2">
                                      <span
                                        className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                                          item.status === 'উপস্থিত'
                                            ? 'bg-emerald-500/20 text-emerald-300'
                                            : 'bg-rose-500/20 text-rose-300'
                                        }`}
                                      >
                                        {item.status}
                                      </span>
                                      {isTeacherOrHost && (
                                        <button
                                          type="button"
                                          onClick={async () => {
                                            if (!window.confirm('এই তারিখের হাজিরা রেকর্ডটি ডিলিট করতে চান?')) return;
                                            await deleteDoc(doc(db, 'group_attendance', item.id));
                                            showToast('🗑️ হাজিরা রেকর্ড ডিলিট হয়েছে!');
                                          }}
                                          className="text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 hover:bg-rose-500/30 font-bold"
                                        >
                                          ডিলিট
                                        </button>
                                      )}
                                    </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </>
                ) : (
                  <div className={`p-4 rounded-2xl border space-y-2.5 ${cardBg}`}>
                    {!lcUser ? (
                      <div className="text-center py-4 space-y-2">
                        <p className="text-xs text-slate-400">
                          আপনার ব্যক্তিগত উপস্থিতি দেখতে পোর্টাল নম্বর দিয়ে লগইন করুন।
                        </p>
                        <button
                          type="button"
                          onClick={() => setShowLcPortalModal(true)}
                          className="px-4 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold"
                        >
                          পোর্টাল লগইন
                        </button>
                      </div>
                    ) : (() => {
                      const myHistory = attendanceRecords
                        .map((rec) => {
                          const found = (rec.records || []).find(
                            (r) => r.uid === lcUser.id || (lcUser.phone && r.phone === lcUser.phone)
                          );
                          return found ? { date: rec.date, status: found.status } : null;
                        })
                        .filter(Boolean);
                      const myPresent = myHistory.filter((h) => h.status === 'উপস্থিত').length;

                      return (
                        <>
                          <div className="flex items-center justify-between border-b border-slate-700/50 pb-2">
                            <div>
                              <h4 className="text-xs font-extrabold text-emerald-400">
                                📋 {lcUser.name}-এর উপস্থিতি ({lcUser.roll})
                              </h4>
                              <span className="text-[10px] text-slate-400">
                                মোট ক্লাস: {myHistory.length} • উপস্থিত: {myPresent} দিন
                              </span>
                            </div>
                          </div>

                          {myHistory.length === 0 ? (
                            <p className="text-xs text-slate-400 text-center py-3">
                              আপনার কোনো উপস্থিতির রেকর্ড এখনো যুক্ত হয়নি।
                            </p>
                          ) : (
                            <div className="space-y-1.5">
                              {myHistory.map((item, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-slate-800/40"
                                >
                                  <span className="text-slate-200 font-semibold">📅 {item.date}</span>
                                  <span
                                    className={`px-2.5 py-0.5 rounded-lg font-bold text-[11px] ${
                                      item.status === 'উপস্থিত'
                                        ? 'bg-emerald-500/20 text-emerald-300'
                                        : 'bg-rose-500/20 text-rose-300'
                                    }`}
                                  >
                                    {item.status}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                )}
              </div>
            )}

            {groupSubTab === 'exams' && (
  <div className="space-y-3">
    {isTeacherOrHost && (
      <form
        onSubmit={handleSaveClassExam}
        className={`p-4 rounded-2xl border space-y-3 ${cardBg}`}
      >
        <input
          type="text"
          value={examForm.title || ''}
          onChange={(e) => setExamForm({ ...examForm, title: e.target.value })}
          placeholder="পরীক্ষার নাম (যেমন: অধ্যায় ১২ মডেল টেস্ট)"
          className="w-full px-3 py-2 rounded-xl bg-slate-900/70 border border-white/10 text-sm text-white"
        />

        <div className="grid grid-cols-2 gap-2">
          <select
            value={examForm.type || 'MCQ'}
            onChange={(e) => setExamForm({ ...examForm, type: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-slate-900/70 border border-white/10 text-xs text-white"
          >
            <option value="MCQ">অনলাইন MCQ</option>
            <option value="সৃজনশীল">অনলাইন সৃজনশীল</option>
            <option value="অফলাইন">অফলাইন পরীক্ষা</option>
          </select>

          <input
            type="text"
            value={examForm.dateTime || ''}
            onChange={(e) => setExamForm({ ...examForm, dateTime: e.target.value })}
            placeholder="তারিখ ও সময় (যেমন: রবিবার ১১টা)"
            className="w-full px-3 py-2 rounded-xl bg-slate-900/70 border border-white/10 text-xs text-white"
          />
        </div>

        {(examForm.type || 'MCQ') === 'অফলাইন' ? (
          /* অফলাইন পরীক্ষার তথ্য ফর্ম */
          <div className="space-y-2.5 p-3 rounded-xl bg-amber-500/5 border border-amber-500/20">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={examForm.venue || ''}
                onChange={(e) => setExamForm({ ...examForm, venue: e.target.value })}
                placeholder="স্থান / রুম নং (যেমন: রুম ১০২)"
                className="w-full px-3 py-2 rounded-xl bg-slate-900/70 border border-white/10 text-xs text-white"
              />
              <input
                type="text"
                value={examForm.totalMarks || ''}
                onChange={(e) => setExamForm({ ...examForm, totalMarks: e.target.value })}
                placeholder="পূর্ণমান (যেমন: ১০০)"
                className="w-full px-3 py-2 rounded-xl bg-slate-900/70 border border-white/10 text-xs text-white"
              />
            </div>
            <textarea
              rows="3"
              value={examForm.syllabus || ''}
              onChange={(e) => setExamForm({ ...examForm, syllabus: e.target.value })}
              placeholder="সিলেবাস ও জরুরি নির্দেশনা লিখুন (যেমন: অধ্যায় ১-৩, ক্যালকুলেটর নিষিদ্ধ...)"
              className="w-full px-3 py-2 rounded-xl bg-slate-900/70 border border-white/10 text-xs text-white"
            />
          </div>
        ) : (
          /* অনলাইন MCQ ও সৃজনশীল একাধিক প্রশ্নের তালিকা */
          <>
            <div className="space-y-2.5">
              {(examForm.questions || [{ question: '', optA: '', optB: '', optC: '', optD: '', correctOption: '' }]).map((qItem, qIdx, arr) => {
                const updateQ = (field, val) => {
                  const updated = [...arr];
                  updated[qIdx] = { ...updated[qIdx], [field]: val };
                  setExamForm({ ...examForm, questions: updated });
                };
                return (
                  <div key={qIdx} className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] font-bold text-indigo-300">প্রশ্ন {qIdx + 1}</span>
                      {arr.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = arr.filter((_, i) => i !== qIdx);
                            setExamForm({ ...examForm, questions: updated });
                          }}
                          className="text-[11px] text-rose-400 hover:underline"
                        >
                          মুছুন
                        </button>
                      )}
                    </div>

                    <textarea
                      rows="2"
                      value={qItem.question || ''}
                      onChange={(e) => updateQ('question', e.target.value)}
                      placeholder={`প্রশ্ন ${qIdx + 1} লিখুন...`}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900/70 border border-white/10 text-xs text-white"
                    />

                    {(examForm.type || 'MCQ') === 'MCQ' && (
                      <div className="space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={qItem.optA || ''}
                            onChange={(e) => updateQ('optA', e.target.value)}
                            placeholder="অপশন (ক)"
                            className="w-full px-3 py-1.5 rounded-xl bg-slate-900/70 border border-white/10 text-xs text-white"
                          />
                          <input
                            type="text"
                            value={qItem.optB || ''}
                            onChange={(e) => updateQ('optB', e.target.value)}
                            placeholder="অপশন (খ)"
                            className="w-full px-3 py-1.5 rounded-xl bg-slate-900/70 border border-white/10 text-xs text-white"
                          />
                          <input
                            type="text"
                            value={qItem.optC || ''}
                            onChange={(e) => updateQ('optC', e.target.value)}
                            placeholder="অপশন (গ)"
                            className="w-full px-3 py-1.5 rounded-xl bg-slate-900/70 border border-white/10 text-xs text-white"
                          />
                          <input
                            type="text"
                            value={qItem.optD || ''}
                            onChange={(e) => updateQ('optD', e.target.value)}
                            placeholder="অপশন (ঘ)"
                            className="w-full px-3 py-1.5 rounded-xl bg-slate-900/70 border border-white/10 text-xs text-white"
                          />
                        </div>
                        <select
                          value={qItem.correctOption || ''}
                          onChange={(e) => updateQ('correctOption', e.target.value)}
                          className="w-full px-3 py-1.5 rounded-xl bg-slate-900/70 border border-white/10 text-xs text-emerald-300"
                        >
                          <option value="">সঠিক উত্তর বাছাই করুন (ঐচ্ছিক)</option>
                          <option value="0">অপশন (ক)</option>
                          <option value="1">অপশন (খ)</option>
                          <option value="2">অপশন (গ)</option>
                          <option value="3">অপশন (ঘ)</option>
                        </select>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                const current = examForm.questions || [{ question: '', optA: '', optB: '', optC: '', optD: '', correctOption: '' }];
                setExamForm({
                  ...examForm,
                  questions: [...current, { question: '', optA: '', optB: '', optC: '', optD: '', correctOption: '' }]
                });
              }}
              className="w-full py-2 rounded-xl border border-dashed border-indigo-400/50 text-indigo-300 hover:bg-indigo-500/10 text-xs font-bold"
            >
              + আরও প্রশ্ন যোগ করুন
            </button>
          </>
        )}

        <button
          type="submit"
          className="w-full bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl text-xs font-bold"
        >
          {(examForm.type || 'MCQ') === 'অফলাইন' ? 'অফলাইন পরীক্ষা প্রকাশ করুন' : 'পরীক্ষা প্রকাশ করুন'}
        </button>
      </form>
    )}

{classExams.map((ex) => {
  const isOffline = ex.type === 'অফলাইন';
  const qList = !isOffline
    ? (ex.questions && ex.questions.length > 0
        ? ex.questions
        : (ex.question || ex.resultsText)
          ? [{
              question: ex.question || ex.resultsText,
              optA: ex.options?.[0] || '',
              optB: ex.options?.[1] || '',
              optC: ex.options?.[2] || '',
              optD: ex.options?.[3] || '',
              correctOption: ex.correctOption ?? ''
            }]
          : [])
    : [];

  const isSubmitted = !!examSubmitted[ex.id];
  const userAns = examAnswers[ex.id] || {};
  const gradableCount = qList.filter(
    (q) => q.correctOption !== '' && q.correctOption !== undefined
  ).length;
  const correctCount = qList.reduce((acc, q, idx) => {
    if (
      q.correctOption !== '' &&
      q.correctOption !== undefined &&
      String(userAns[idx]) === String(q.correctOption)
    ) {
      return acc + 1;
    }
    return acc;
  }, 0);
  const scorePercent =
    gradableCount > 0 ? Math.round((correctCount / gradableCount) * 100) : 0;

  // এই পরীক্ষার জন্য সব স্টুডেন্টের জমা দেওয়া ফলাফল
  const thisExamResults = examSubmissions
    .filter((sub) => sub.examId === ex.id)
    .sort((a, b) => (b.clientTime || 0) - (a.clientTime || 0));

  return (
    <div key={ex.id} className={`p-4 rounded-2xl border space-y-3 ${cardBg}`}>
      <div className="flex justify-between items-start gap-2">
        <div>
          <span
            className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border mb-1 ${
              isOffline
                ? 'bg-amber-500/20 text-amber-300 border-amber-400/20'
                : 'bg-indigo-500/20 text-indigo-300 border-indigo-400/20'
            }`}
          >
            {isOffline ? 'অফলাইন পরীক্ষা' : `${ex.type || 'পরীক্ষা'} • ${qList.length}টি প্রশ্ন`}
          </span>
          <h4 className="font-bold text-sm text-white">{ex.title}</h4>
          {ex.dateTime && (
            <p className="text-[11px] text-amber-300 mt-0.5">🕒 {ex.dateTime}</p>
          )}
        </div>
        {isTeacherOrHost && (
          <button
            onClick={() => handleUniversalDelete('group_exams', ex)}
            className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 shrink-0"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* স্টুডেন্টের নিজের ফলাফল কার্ড (সাবমিট করার পর) */}
      {!isOffline && isSubmitted && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-emerald-300">
              {gradableCount > 0
                ? `🎉 আপনার ফলাফল: ${correctCount} / ${gradableCount} (${scorePercent}%)`
                : '✅ আপনার উত্তরগুলো জমা হয়েছে!'}
            </p>
            {gradableCount > 0 && (
              <p className="text-[11px] text-slate-300 mt-0.5">
                সঠিক: {correctCount} • ভুল: {gradableCount - correctCount}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setExamSubmitted((prev) => ({ ...prev, [ex.id]: false }));
              setExamAnswers((prev) => ({ ...prev, [ex.id]: {} }));
            }}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-white border border-white/10 shrink-0"
          >
            আবার চেষ্টা করুন
          </button>
        </div>
      )}

      {isOffline ? (
        <div className="bg-amber-500/5 p-3 rounded-xl border border-amber-500/15 space-y-1.5 text-xs text-slate-200">
          {ex.venue && <p>📍 <span className="font-bold text-amber-300">স্থান/রুম:</span> {ex.venue}</p>}
          {ex.totalMarks && <p>📝 <span className="font-bold text-amber-300">পূর্ণমান:</span> {ex.totalMarks}</p>}
          {ex.syllabus && (
            <p className="whitespace-pre-wrap leading-relaxed pt-1 border-t border-white/10">
              {ex.syllabus}
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {qList.map((qItem, qIdx) => {
            const opts = [qItem.optA, qItem.optB, qItem.optC, qItem.optD].filter(Boolean);
            const labels = ['ক', 'খ', 'গ', 'ঘ'];
            const selectedIdx = userAns[qIdx];

            return (
              <div key={qIdx} className="bg-white/5 p-3 rounded-xl border border-white/5 space-y-2">
                <p className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
                  <span className="font-bold text-indigo-300 mr-1">{qIdx + 1}.</span>
                  {qItem.question}
                </p>

                {opts.length > 0 && (
                  <div className="grid grid-cols-1 gap-1.5">
                    {opts.map((opt, idx) => {
                      const isSelected = selectedIdx === idx;
                      const isCorrect =
                        qItem.correctOption !== '' &&
                        qItem.correctOption !== undefined &&
                        String(qItem.correctOption) === String(idx);

                      let btnStyle =
                        'bg-slate-900/70 hover:bg-indigo-600/20 border-white/10 text-slate-200';
                      if (!isSubmitted && isSelected) {
                        btnStyle = 'bg-indigo-600/40 border-indigo-400 text-white font-bold';
                      } else if (isSubmitted) {
                        if (isCorrect) {
                          btnStyle = 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-bold';
                        } else if (isSelected && !isCorrect) {
                          btnStyle = 'bg-rose-500/20 border-rose-400 text-rose-200';
                        }
                      }

                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={isSubmitted}
                          onClick={() => {
                            setExamAnswers((prev) => ({
                              ...prev,
                              [ex.id]: { ...(prev[ex.id] || {}), [qIdx]: idx }
                            }));
                          }}
                          className={`w-full text-left px-3 py-2 rounded-xl border text-xs transition-colors flex items-center justify-between gap-2 ${btnStyle}`}
                        >
                          <span>
                            <span className="font-bold mr-2">({labels[idx]})</span>
                            {opt}
                          </span>
                          {isSubmitted && isCorrect && <span>✅</span>}
                          {isSubmitted && isSelected && !isCorrect && <span>❌</span>}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {/* পরীক্ষা সাবমিট বাটন */}
          {!isSubmitted && qList.some((q) => q.optA || q.optB || q.optC || q.optD) && (
            <button
              type="button"
              onClick={() => handleSubmitClassExam(ex, qList, userAns)}
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 rounded-xl text-xs font-bold"
            >
              ✅ পরীক্ষা সাবমিট করুন
            </button>
          )}
        </div>
      )}

      {/* শিক্ষক / হোস্টের জন্য শিক্ষার্থীদের ফলাফলের তালিকা */}
      {isTeacherOrHost && !isOffline && (
        <div className="mt-2 p-3 rounded-xl bg-indigo-500/10 border border-indigo-400/20 space-y-2">
          <p className="text-[11px] font-bold text-indigo-300">
            📊 শিক্ষার্থীদের ফলাফল ({thisExamResults.length} জন জমা দিয়েছে)
          </p>
          {thisExamResults.length === 0 ? (
            <p className="text-[11px] text-slate-400">এখনো কেউ পরীক্ষা সাবমিট করেনি।</p>
          ) : (
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {thisExamResults.map((res) => (
                <div
                  key={res.id}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-900/70 border border-white/5 text-xs"
                >
                  <span className="font-medium text-white truncate pr-2">
                    👤 {res.studentName || 'Student'}
                  </span>
                  <span className="font-bold text-emerald-300 shrink-0">
                    {res.total > 0 ? `${res.score}/${res.total} (${res.percent}%)` : 'জমা দিয়েছে'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
})}

  </div>
)}

 

    
            {groupSubTab === 'classes' && (
              <div className="space-y-3">
                {isTeacherOrHost && (
                  <form onSubmit={handleAddRecordedClass} className={`p-4 rounded-2xl border space-y-2 ${cardBg}`}>
                    <input type="text" value={classForm.title} onChange={(e) => setClassForm({ ...classForm, title: e.target.value })} placeholder="ভিডিওর শিরোনাম" className={`w-full rounded-xl border px-3 py-2 text-xs ${inputBg}`} />
                    <input type="url" value={classForm.videoUrl} onChange={(e) => setClassForm({ ...classForm, videoUrl: e.target.value })} placeholder="YouTube / Drive লিংক" className={`w-full rounded-xl border px-3 py-2 text-xs ${inputBg}`} />
                    <button type="submit" className="bg-violet-600 text-white px-4 py-2 rounded-xl text-xs font-bold">যুক্ত করুন</button>
                  </form>
                )}
                {recordedClasses.map(rc => {
  const { embedUrl, thumbUrl } = getVideoData(rc.videoUrl);
  return (
    <div key={rc.id} className={`p-3 rounded-2xl border space-y-2.5 ${cardBg}`}>
      {embedUrl ? (
        <div
        onClick={() => setActiveVideo({ id: rc.id, title: rc.title, embedUrl })}
          className="relative w-full aspect-video rounded-xl overflow-hidden bg-slate-900 border border-white/10 cursor-pointer"
        >
          {thumbUrl ? (
            <img
              src={thumbUrl}
              alt={rc.title || 'Video Thumbnail'}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-indigo-950 to-slate-900 text-slate-300">
              <span className="text-3xl mb-1">🎬</span>
              <span className="text-[11px] opacity-80">ভিডিও দেখতে ট্যাপ করুন</span>
            </div>
          )}
        </div>
      ) : (
        <a
          href={rc.videoUrl}
          target="_blank"
          rel="noreferrer"
          className="block w-full aspect-video rounded-xl overflow-hidden bg-slate-900 border border-white/10 flex flex-col items-center justify-center text-slate-300"
        >
          <span className="text-3xl mb-1">🎬</span>
          <span className="text-[11px] opacity-80">ভিডিও দেখতে ট্যাপ করুন</span>
        </a>
      )}
      <div className="flex justify-between items-center gap-2 px-1">
        <h4 className="font-bold text-sm truncate">{rc.title}</h4>
        {isTeacherOrHost && (
          <button
            onClick={() => handleUniversalDelete('recorded_classes', rc)}
            className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 shrink-0"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
})}

{activeVideo && (
  <div className="fixed inset-0 z-50 bg-[#020617] flex flex-col">
    {/* হেডার */}
    <div className="flex items-center justify-between px-4 py-3 bg-slate-950/95 border-b border-white/10 shrink-0">
      <h3 className="text-sm font-bold text-white truncate pr-3">
        {activeVideo.title}
      </h3>
      <button
        onClick={() => setActiveVideo(null)}
        className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-white shrink-0"
      >
        ✕ বন্ধ করুন
      </button>
    </div>

    {/* প্রিমিয়াম কাস্টম ভিডিও প্লেয়ার */}
<div
  ref={playerContainerRef}
  className={`relative w-full bg-black shrink-0 overflow-hidden select-none group ${
    ytIsFullscreen ? 'fixed inset-0 z-[100] h-screen' : 'aspect-video'
  }`}
>
  {/* ইউটিউব প্লেয়ার (pointer-events-none থাকায় সরাসরি ইউটিউবে ক্লিক করা যাবে না) */}
  <div id="custom-yt-player" className="w-full h-full pointer-events-none" />

  {/* ডাবল ট্যাপ লেয়ার (বাম পাশে -10s, ডান পাশে +10s) */}
  <div className="absolute inset-0 z-10 flex">
    <div onClick={() => handlePlayerTap('left')} className="w-1/2 h-full" />
    <div onClick={() => handlePlayerTap('right')} className="w-1/2 h-full" />
  </div>

  {/* ডাবল ট্যাপ অ্যানিমেটেড ফিডব্যাক */}
  {seekFeedback && (
    <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
      <div className="px-5 py-2.5 rounded-full bg-slate-950/80 backdrop-blur-md border border-indigo-400/40 text-white text-xs font-bold shadow-[0_0_25px_rgba(99,102,241,0.45)] flex items-center gap-2 animate-pulse">
        {seekFeedback}
      </div>
    </div>
  )}

  {/* প্রিমিয়াম কাস্টম কন্ট্রোল বার */}
  {showControls && (
    <div className="absolute inset-0 z-20 flex flex-col justify-between bg-gradient-to-t from-[#020617]/95 via-[#020617]/20 to-[#020617]/70 p-3.5 pointer-events-none transition-opacity duration-300">
      {/* ওপরে ভিডিওর নাম ও লাইভ ব্যাজ */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-white/95 truncate px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 shadow-sm">
          {activeVideo.title}
        </span>
      </div>

      {/* মাঝখানে প্রিমিয়াম গ্লাস বাটন: -10s | Play/Pause | +10s */}
      <div className="flex items-center justify-center gap-7 pointer-events-auto">
        <button
          type="button"
          onClick={() => seekYtBy(-10)}
          className="w-11 h-11 rounded-full bg-slate-950/60 backdrop-blur-md border border-white/20 text-white flex flex-col items-center justify-center shadow-lg hover:bg-white/15 active:scale-90 transition-all"
          title="১০ সেকেন্ড পেছান"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 17l-5-5 5-5M18 17l-5-5 5-5" />
          </svg>
          <span className="text-[8px] font-extrabold leading-none -mt-0.5">10s</span>
        </button>

        <button
          type="button"
          onClick={toggleYtPlay}
          className="w-14 h-14 rounded-full bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 border border-white/30 text-white flex items-center justify-center shadow-[0_0_25px_rgba(99,102,241,0.55)] hover:brightness-110 active:scale-90 transition-all"
          title={ytPlaying ? 'বিরতি দিন' : 'চালান'}
        >
          {ytPlaying ? (
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="5" width="4" height="14" rx="1.5" />
              <rect x="14" y="5" width="4" height="14" rx="1.5" />
            </svg>
          ) : (
            <svg className="w-6 h-6 ml-0.5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11-6.86a1 1 0 0 0 0-1.72l-11-6.86a1 1 0 0 0-1.5.86z" />
            </svg>
          )}
        </button>

        <button
          type="button"
          onClick={() => seekYtBy(10)}
          className="w-11 h-11 rounded-full bg-slate-950/60 backdrop-blur-md border border-white/20 text-white flex flex-col items-center justify-center shadow-lg hover:bg-white/15 active:scale-90 transition-all"
          title="১০ সেকেন্ড আগান"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M13 17l5-5-5-5M6 17l5-5-5-5" />
          </svg>
          <span className="text-[8px] font-extrabold leading-none -mt-0.5">10s</span>
        </button>
      </div>

      {/* নিচে কাস্টম স্লাইডার, সময়, স্পিড এবং ফুলস্ক্রিন */}
      <div className="space-y-2 pointer-events-auto">
        {/* স্মুথ প্রোগ্রেস বার */}
        <input
          type="range"
          min={0}
          max={ytDuration || 100}
          value={ytCurrentTime}
          onChange={handleYtSeekBar}
          className="w-full h-1.5 rounded-full bg-white/20 accent-indigo-400 cursor-pointer hover:h-2 transition-all"
        />

        <div className="flex items-center justify-between gap-2">
          {/* সময় ব্যাজ */}
          <div className="px-2.5 py-1 rounded-lg bg-slate-950/60 backdrop-blur-md border border-white/10 text-[10px] font-bold text-slate-100 tabular-nums tracking-wide">
            <span>{formatYtTime(ytCurrentTime)}</span>
            <span className="text-slate-400 mx-1">/</span>
            <span className="text-slate-300">{formatYtTime(ytDuration)}</span>
          </div>

          <div className="flex items-center gap-1.5">
            {/* স্পিড পিল বাটন */}
            <div className="flex items-center bg-slate-950/60 backdrop-blur-md border border-white/15 rounded-lg p-0.5 gap-0.5">
              {[0.75, 1, 1.25, 1.5, 2].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => handleYtSpeedChange(spd)}
                  className={`px-1.5 py-0.5 rounded-md text-[9px] font-extrabold transition-all ${
                    ytSpeed === spd
                      ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>

            {/* কাস্টম ফুলস্ক্রিন আইকন বাটন */}
            <button
              type="button"
              onClick={toggleCustomFullscreen}
              className="p-1.5 rounded-lg bg-slate-950/60 backdrop-blur-md border border-white/20 text-white hover:bg-white/15 active:scale-90 transition-all"
              title={ytIsFullscreen ? 'ছোট স্ক্রিন' : 'বড় স্ক্রিন'}
            >
              {ytIsFullscreen ? (
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
                </svg>
              ) : (
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )}
</div>


    {/* লাইক ও কমেন্ট কাউন্ট বার */}
    <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900/90 border-b border-white/10 shrink-0">
      <button
        type="button"
        onClick={handleToggleVideoLike}
        className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
          videoLikes.includes(lcUser?.id || user?.uid)
            ? 'bg-blue-600/20 border-blue-500/50 text-blue-400'
            : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
        }`}
      >
        <span>{videoLikes.includes(lcUser?.id || user?.uid) ? '👍' : '👍🏻'}</span>
        <span>লাইক ({videoLikes.length})</span>
      </button>
      <span className="text-xs text-slate-400 font-semibold">
        💬 কমেন্ট ({videoComments.length})
      </span>
    </div>

    {/* কমেন্ট তালিকা */}
    <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 bg-[#020617]">
      {videoComments.length === 0 ? (
        <p className="text-center text-xs text-slate-500 py-8">
          এখনো কোনো কমেন্ট নেই। প্রথম কমেন্টটি আপনি করুন!
        </p>
      ) : (
        videoComments.map((c) => (
          <div
            key={c.id}
            className="p-3 rounded-2xl bg-slate-900/80 border border-white/10 space-y-1"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-indigo-300">{c.senderName}</span>
                {c.senderRole === 'host' && (
                  <span className="text-[9px] bg-amber-400 text-black px-1.5 rounded font-bold">HOST</span>
                )}
                {c.senderRole === 'teacher' && (
                  <span className="text-[9px] bg-emerald-400 text-black px-1.5 rounded font-bold">TEACHER</span>
                )}
              </div>
              <span className="text-[10px] text-slate-500">{c.timeStr}</span>
            </div>
            <p className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">{c.text}</p>
          </div>
        ))
      )}
    </div>

    {/* কমেন্ট লেখার ইনপুট বার */}
    <form
      onSubmit={handleSendVideoComment}
      className="p-3 bg-slate-950 border-t border-white/10 flex items-center gap-2 shrink-0"
    >
      <input
        type="text"
        value={videoCommentInput}
        onChange={(e) => setVideoCommentInput(e.target.value)}
        placeholder="ভিডিওটি নিয়ে প্রশ্ন বা কমেন্ট লিখুন..."
        className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-xs text-white placeholder-slate-400 outline-none focus:border-indigo-500"
      />
      <button
        type="submit"
        disabled={!videoCommentInput.trim()}
        className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-xs font-bold text-white shrink-0"
      >
        পাঠান
      </button>
    </form>
  </div>
)}




              </div>
            )}

            {groupSubTab === 'leaderboard' && (
              <div className={`p-4 rounded-2xl border space-y-2 ${cardBg}`}>
                <h3 className="text-sm font-bold text-amber-400">🏆 লিডারবোর্ড</h3>
                {[...groupMembers].sort((a, b) => (b.xp || 0) - (a.xp || 0)).map((m, i) => (
                  <div key={m.uid} className="flex justify-between p-2 rounded-xl bg-slate-800/40 text-xs">
                    <span>#{i + 1} {m.displayName}</span>
                    <span className="font-bold text-amber-300">{m.xp || 150} XP</span>
                  </div>
                ))}
              </div>
            )}

                          {groupSubTab === 'manage' && isTeacherOrHost && (
                <div className="space-y-3">
                  {/* ১. সদস্য ও আবেদন ডিরেক্টরি (সবার উপরে) */}
                  {isTeacherOrHost && (
                    <div className={`p-4 rounded-2xl border space-y-3 ${cardBg}`}>
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-blue-400">
                          🎓 সদস্য ও আবেদন ডিরেক্টরি ({lcAllMembers.length})
                        </h4>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-300 font-semibold">
                          {isHost ? 'Host Full Access' : 'Teacher Mode'}
                        </span>
                      </div>

                      <div className="relative">
                        <input
                          type="text"
                          value={lcSearchQuery}
                          onChange={(e) => setLcSearchQuery(e.target.value)}
                          placeholder="🔍 নাম, রোল নম্বর, মোবাইল বা ইমেইল দিয়ে খুঁজুন..."
                          className={`w-full px-3.5 py-2 rounded-xl border text-xs outline-none focus:border-blue-500 ${inputBg}`}
                        />
                        {lcSearchQuery && (
                          <button
                            type="button"
                            onClick={() => setLcSearchQuery('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 hover:text-white"
                          >
                            ✕
                          </button>
                        )}
                      </div>

                      <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                        {[
                          { id: 'all', label: `সব (${lcAllMembers.length})` },
                          { id: 'pending', label: `অপেক্ষমাণ (${lcAllMembers.filter(x => x.status === 'pending').length})` },
                          { id: 'Student', label: 'Student' },
                          { id: 'Teacher', label: 'Teacher' }
                        ].map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setLcRoleFilter(tab.id)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition shrink-0 ${
                              lcRoleFilter === tab.id
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-800/60 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      <div className="space-y-2 max-h-80 overflow-y-auto pr-0.5">
                        {lcAllMembers
                          .filter((m) => {
                            if (lcRoleFilter === 'pending' && m.status !== 'pending') return false;
                            if (lcRoleFilter === 'Student' && m.role !== 'Student') return false;
                            if (lcRoleFilter === 'Teacher' && m.role !== 'Teacher') return false;
                            const q = lcSearchQuery.trim().toLowerCase();
                            if (!q) return true;
                            return (
                              (m.name || '').toLowerCase().includes(q) ||
                              (m.roll || '').toLowerCase().includes(q) ||
                              (m.phone || '').toLowerCase().includes(q) ||
                              (m.appliedByEmail || '').toLowerCase().includes(q)
                            );
                          })
                          .map((m) => (
                            <div
                              key={m.id}
                              onClick={() => setEditingLcMember(m)}
                              className="p-3 rounded-xl bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800 hover:border-blue-500/40 cursor-pointer flex items-center justify-between gap-2 transition"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <p className="font-bold text-xs text-white truncate">{m.name}</p>
                                  <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${
                                    m.role === 'Teacher' ? 'bg-purple-500/20 text-purple-300' : 'bg-blue-500/20 text-blue-300'
                                  }`}>
                                    {m.role}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                                  রোল: <b className="text-blue-400">{m.roll || 'অনির্ধারিত'}</b> • 📱 {m.phone}
                                </p>
                                {m.appliedByEmail && (
                                  <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                                    ✉️ {m.appliedByEmail}
                                  </p>
                                )}
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  m.status === 'approved' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
                                }`}>
                                  {m.status === 'approved' ? 'Approved' : 'Pending'}
                                </span>
                                <span className="text-xs text-slate-400">›</span>
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* ২. নতুন গ্রুপ তৈরি */}
                  <form onSubmit={handleCreateGroup} className={`p-4 rounded-2xl border space-y-2 ${cardBg}`}>
                    <h3 className="text-sm font-bold text-emerald-400">নতুন গ্রুপ তৈরি</h3>
                    <input type="text" value={newGroupName} onChange={(e) => setNewGroupName(e.target.value)} placeholder="গ্রুপের নাম" className={`w-full px-3 py-2 rounded-xl border text-xs ${inputBg}`} />
                    <button type="submit" className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-xs font-bold">তৈরি করুন</button>
                  </form>

                  {/* ৩. পুরোনো Google ইউজার রোল তালিকা */}
                  {isHost && allUsers.map(u => (
                    <div key={u.uid} className={`p-3 rounded-xl border flex justify-between items-center text-xs ${cardBg}`}>
                      <span>{u.displayName} ({u.role})</span>
                      {!HOST_EMAILS.includes(u.email?.toLowerCase()) && (
                        <button onClick={() => handleToggleUserRole(u, u.role === 'teacher' ? 'student' : 'teacher')} className="bg-indigo-600 text-white px-2.5 py-1 rounded-lg font-bold">
                          {u.role === 'teacher' ? 'Student করুন' : 'Teacher বানান'}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
              )
        )}
        {/* ট্যাব ৩: AI QUIZ, 1v1 QUIZ BATTLE & ANTI-CHEATING EXAM MODE */}
        {activeTab === 'exam' && (
          <div className="space-y-4">
            <div className={`p-4 rounded-2xl border space-y-3 ${cardBg}`}>
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-base flex items-center gap-2"><HelpCircle className="w-5 h-5 text-indigo-400" /> AI Practice Quiz ও 1v1 Battle</h2>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setBattleMode(!battleMode)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 ${battleMode ? 'bg-amber-500 text-black' : 'bg-slate-800 text-slate-300'}`}
                  >
                    <Swords className="w-3.5 h-3.5" /> 1v1 Battle
                  </button>
                  <button
                    onClick={() => setAntiCheatMode(!antiCheatMode)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 ${antiCheatMode ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-300'}`}
                  >
                    <Shield className="w-3.5 h-3.5" /> Anti-Cheat
                  </button>
                </div>
              </div>

              {antiCheatMode && (
                <div className="p-2 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200 flex justify-between">
                  <span>🛡️ অ্যান্টি-চিটিং এক্সাম মোড সক্রিয়</span>
                  <strong>সতর্কতা: {cheatWarnings}</strong>
                </div>
              )}

              <div className="flex gap-2">
                <input type="text" value={examTopic} onChange={(e) => setExamTopic(e.target.value)} placeholder="অধ্যায়ের নাম লিখুন..." className={`flex-1 rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputBg}`} />
                <button onClick={handleGenerateQuiz} disabled={loadingQuiz || !examTopic.trim()} className="bg-indigo-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold">{loadingQuiz ? '...' : 'শুরু'}</button>
              </div>
            </div>

            {quizQuestions.length > 0 && !quizFinished && (
              <div className={`p-5 rounded-2xl border space-y-4 ${cardBg}`}>
                <div className="flex justify-between text-xs font-semibold text-indigo-400">
                  <span>প্রশ্ন {currentQIndex + 1} / {quizQuestions.length}</span>
                  <span>{battleMode ? `⚔️ আপনি: ${quizScore} | প্রতিদ্বন্দ্বী: ${rivalScore}` : `স্কোর: ${quizScore}`}</span>
                </div>
                <h3 className="font-bold text-base">{quizQuestions[currentQIndex].question}</h3>
                <div className="space-y-2">
                  {quizQuestions[currentQIndex].options.map((opt, idx) => {
                    const isCorrect = idx === quizQuestions[currentQIndex].correctIndex;
                    const isSelected = idx === selectedOption;
                    let btnStyle = darkMode ? 'bg-[#1a2236] border-slate-700' : 'bg-slate-50 border-slate-200';
                    if (selectedOption !== null) {
                      if (isCorrect) btnStyle = 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-semibold';
                      else if (isSelected) btnStyle = 'bg-rose-500/20 border-rose-500 text-rose-300';
                    }
                    return (
                      <button key={idx} onClick={() => handleOptionSelect(idx)} disabled={selectedOption !== null} className={`w-full text-left p-3.5 rounded-xl border text-sm flex justify-between ${btnStyle}`}>
                        <span>{opt}</span>
                        {selectedOption !== null && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                        {selectedOption !== null && isSelected && !isCorrect && <XCircle className="w-4 h-4 text-rose-400" />}
                      </button>
                    );
                  })}
                </div>
                {selectedOption !== null && (
                  <>
                    <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-xs"><strong className="text-indigo-300">ব্যাখ্যা: </strong>{cleanAiOutput(quizQuestions[currentQIndex].explanation)}</div>
                    <button onClick={() => currentQIndex + 1 < quizQuestions.length ? (setCurrentQIndex(i => i + 1), setSelectedOption(null)) : setQuizFinished(true)} className="w-full bg-indigo-600 text-white py-3 rounded-xl font-semibold text-sm">{currentQIndex + 1 === quizQuestions.length ? 'ফলাফল দেখুন' : 'পরবর্তী প্রশ্ন'}</button>
                  </>
                )}
              </div>
            )}

            {quizFinished && (
              <div className={`p-6 rounded-2xl border text-center space-y-3 ${cardBg}`}>
                <Award className="w-12 h-12 text-amber-400 mx-auto" />
                <h3 className="text-xl font-bold">
                  {battleMode ? (quizScore >= rivalScore ? `🏆 আপনি জয়ী! (${quizScore} - ${rivalScore})` : `⚔️ প্রতিদ্বন্দ্বী জয়ী (${quizScore} - ${rivalScore})`) : `স্কোর: ${quizScore} / ${quizQuestions.length}`}
                </h3>
                <button onClick={handleGenerateQuiz} className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold">আবার খেলুন</button>
              </div>
            )}
        
                {/* --- নতুন টাইমড ও ছবি-ভিত্তিক পরীক্ষা (Timed & Image Exam) --- */}
          <div className="mt-6 space-y-4 border-t border-white/10 pt-5">
            <h3 className="text-sm font-bold text-indigo-300 flex items-center gap-2">
              ⏳ টাইমড ও ছবি-ভিত্তিক পরীক্ষা
            </h3>

            {/* শিক্ষক / হোস্টের জন্য নতুন পরীক্ষা তৈরির ফর্ম */}
            {isTeacherOrHost && (
              <form onSubmit={handleSaveTimedExam} className={`p-4 rounded-2xl border space-y-3 ${cardBg}`}>
                <p className="text-xs font-bold text-amber-300">+ নতুন টাইমড পরীক্ষা তৈরি করুন</p>

                <input
                  type="text"
                  placeholder="পরীক্ষার নাম (যেমন: Physics Chapter 2 Test)"
                  value={timedExamForm.title}
                  onChange={(e) => setTimedExamForm({ ...timedExamForm, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900/70 border border-white/10 text-xs text-white"
                  required
                />

                <div className="flex items-center gap-2">
                  <label className="text-xs text-slate-300 shrink-0">সময় (মিনিট):</label>
                  <input
                    type="number"
                    min="1"
                    max="180"
                    value={timedExamForm.durationMinutes}
                    onChange={(e) => setTimedExamForm({ ...timedExamForm, durationMinutes: e.target.value })}
                    className="w-24 px-3 py-1.5 rounded-xl bg-slate-900/70 border border-white/10 text-xs text-white"
                  />
                </div>

                <textarea
                  rows="3"
                  placeholder="পরীক্ষার শর্তাবলি লিখুন..."
                  value={timedExamForm.rules}
                  onChange={(e) => setTimedExamForm({ ...timedExamForm, rules: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900/70 border border-white/10 text-xs text-white"
                />

                {/* প্রশ্নের ছবি আপলোড (ঐচ্ছিক) */}
                <div className="space-y-1.5">
                  <label className="text-[11px] text-slate-300 block">প্রশ্নের ছবি যুক্ত করুন (ঐচ্ছিক):</label>
                  <input
                    type="file"
                    accept="image/*"
                                          onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (file.size > 900 * 1024) {
                          showToast('⚠️ ছবিটি অনেক বড় (৯০০ KB-এর বেশি)। অনুগ্রহ করে একটু ছোট ছবি বা স্ক্রিনশট দিন।');
                          return;
                        }
                        const reader = new FileReader();
                        reader.onload = (ev) => {
                          setTimedExamForm((prev) => ({
                            ...prev,
                            image: ev.target.result
                          }));
                        };
                        reader.readAsDataURL(file);
                      }}

                    className="text-[11px] text-slate-300 w-full"
                  />
                  {timedExamForm.image && (
                    <img
                      src={timedExamForm.image}
                      alt="Question Preview"
                      className="w-full max-h-40 object-contain rounded-xl border border-white/10 bg-black/40"
                    />
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-2.5 rounded-xl text-xs font-bold"
                >
                  ✅ টাইমড পরীক্ষা প্রকাশ করুন
                </button>
              </form>
            )}

            {/* বাইরে কেবল পরীক্ষার নাম (কার্ড লিস্ট) */}
            <div className="space-y-2.5">
              {timedExams.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">এখনো কোনো টাইমড পরীক্ষা দেওয়া হয়নি।</p>
              ) : (
                timedExams.map((tex) => {
  const mySubmission = examSubmissions.find(
    (s) => s.examId === tex.id && s.studentUid === user?.uid
  );
  const isCompleted = Boolean(mySubmission);

  return (
    <div key={tex.id} className="space-y-2">
      <div
        onClick={() => {
          if (isTeacherOrHost) return;
          if (isCompleted) {
            setViewingTimedResult({ title: tex.title, ...mySubmission });
          } else {
            setSelectedTimedExam(tex);
          }
        }}
        className={`p-4 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
          isCompleted && !isTeacherOrHost
            ? 'bg-emerald-950/30 border-emerald-500/40 cursor-pointer'
            : `${cardBg} cursor-pointer hover:border-indigo-400/50`
        }`}
      >
        <div>
          <h4 className="font-bold text-sm text-white">{tex.title}</h4>
          <p className="text-[11px] text-amber-300 mt-0.5">
            {isCompleted && !isTeacherOrHost
              ? mySubmission.grade
                ? `✅ সম্পন্ন • প্রাপ্ত নম্বর: ${mySubmission.grade}`
                : '✅ জমা সম্পন্ন • মূল্যায়নের অপেক্ষায়'
              : `⏱️ সময়: ${tex.durationMinutes} মিনিট • শর্তাবলি দেখতে ট্যাপ করুন`}
          </p>
        </div>
        {isTeacherOrHost ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleUniversalDelete('timed_exams', tex);
            }}
            className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 shrink-0"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        ) : (
          <span
            className={`text-xs font-bold shrink-0 ${
              isCompleted ? 'text-emerald-400' : 'text-indigo-300'
            }`}
          >
            {isCompleted ? 'ফলাফল দেখুন →' : 'শুরু করুন →'}
          </span>
        )}
      </div>


    {/* শিক্ষক / হোস্টের জন্য জমা হওয়া উত্তরপত্র */}
    {isTeacherOrHost && (() => {
      const subs = examSubmissions.filter((s) => s.examId === tex.id);
      return (
        <div className="mt-2 ml-2 pl-3 border-l-2 border-indigo-500/30 space-y-2">
          <p className="text-[11px] font-bold text-indigo-300">
            📥 জমা হওয়া উত্তরপত্র ({subs.length} জন)
          </p>
          {subs.length === 0 ? (
            <p className="text-[11px] text-slate-400">এখনো কেউ উত্তর জমা দেয়নি।</p>
          ) : (
            subs.map((sub) => (
              <div
                key={sub.id}
                className="p-3 rounded-xl bg-slate-900/80 border border-white/10 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-white">
                    👤 {sub.studentName || 'Student'}
                  </span>
                  {sub.autoSubmitted && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/20">
                      ⏰ অটো-সাবমিট
                    </span>
                  )}
                </div>

                {sub.answerNote && (
                  <p className="text-[11px] text-slate-200 whitespace-pre-wrap bg-white/5 p-2 rounded-lg">
                    {sub.answerNote}
                  </p>
                )}

                {sub.answerImage && (
                  <a href={sub.answerImage} target="_blank" rel="noreferrer">
                    <img
                      src={sub.answerImage}
                      alt="Student Answer"
                      className="w-full max-h-48 object-contain rounded-lg border border-white/10 bg-black/40"
                    />
                  </a>
                )}
                {/* শিক্ষক নম্বর ও মন্তব্য দেওয়ার বক্স */}
<div className="pt-2 border-t border-white/10 flex flex-col gap-1.5">
  <div className="flex gap-1.5">
    <input
      type="text"
      placeholder="নম্বর (যেমন: 8/10)"
      value={timedGradeMap[sub.id] ?? sub.grade ?? ''}
      onChange={(e) =>
        setTimedGradeMap((prev) => ({ ...prev, [sub.id]: e.target.value }))
      }
      className="w-28 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-white/10 text-[11px] text-white"
    />
    <input
      type="text"
      placeholder="মন্তব্য (Feedback)"
      value={timedFeedbackMap[sub.id] ?? sub.feedback ?? ''}
      onChange={(e) =>
        setTimedFeedbackMap((prev) => ({ ...prev, [sub.id]: e.target.value }))
      }
      className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-white/10 text-[11px] text-white"
    />
  </div>
  <button
    type="button"
    onClick={() => handleGradeTimedExam(sub.id)}
    className="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold"
  >
    ✅ নম্বর ও মন্তব্য সেভ করুন
  </button>
</div>

              </div>
            ))
          )}
        </div>
      );
    })()}
  </div>
  );
})

              )}
            </div>
          </div>
{viewingTimedResult && (
  <div
    onClick={() => setViewingTimedResult(null)}
    className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
  >
    <div
      onClick={(e) => e.stopPropagation()}
      className="w-full max-w-sm rounded-3xl bg-[#0f172a] border border-white/15 p-6 text-center shadow-2xl space-y-4"
    >
      <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-2xl">
        🏆
      </div>
      <div>
        <h3 className="text-base font-bold text-white">{viewingTimedResult.title}</h3>
        <p className="text-xs text-emerald-400 mt-1 font-medium">
          আপনি এই পরীক্ষাটি একবার সম্পন্ন করেছেন
        </p>
      </div>

      <div className="p-4 rounded-2xl bg-slate-900/90 border border-white/10 space-y-2">
        <div>
          <p className="text-[11px] text-slate-400">প্রাপ্ত নম্বর</p>
          <p className="text-2xl font-extrabold text-emerald-400 mt-0.5">
            {viewingTimedResult.grade || 'মূল্যায়ন বাকি'}
          </p>
        </div>
        {viewingTimedResult.feedback && (
          <p className="text-xs text-indigo-300 bg-indigo-950/50 border border-indigo-800/40 rounded-xl px-3 py-2 mt-2">
            💬 মন্তব্য: {viewingTimedResult.feedback}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={() => setViewingTimedResult(null)}
        className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold text-xs active:scale-95 transition"
      >
        বন্ধ করুন
      </button>
    </div>
  </div>
)}

          {/* --- শর্তাবলি পপ-আপ (Modal) --- */}
          {selectedTimedExam && (
            <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
              <div className="w-full max-w-md bg-slate-900 border border-white/15 rounded-2xl p-5 space-y-4">
                <div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/20">
                    পরীক্ষার শর্তাবলি
                  </span>
                  <h3 className="text-base font-bold text-white mt-2">{selectedTimedExam.title}</h3>
                  <p className="text-xs text-indigo-300 mt-0.5">⏱️ নির্ধারিত সময়: {selectedTimedExam.durationMinutes} মিনিট</p>
                </div>

                <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {selectedTimedExam.rules}
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedTimedExam(null)}
                    className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
                  >
                    বাতিল করুন
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTimedExam(selectedTimedExam);
                      setTimedSecondsLeft((Number(selectedTimedExam.durationMinutes) || 10) * 60);
                      setSelectedTimedExam(null);
                      setTimedAnswerNote('');
                      setTimedAnswerImage('');
                      setTimedAnswers({});
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white"
                  >
                    ✅ আমি সম্মত, পরীক্ষা শুরু
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* --- চলমান টাইমড পরীক্ষা স্ক্রিন --- */}
          {activeTimedExam && (
            <div className="fixed inset-0 z-50 bg-[#020617] flex flex-col overflow-y-auto p-4 space-y-4">
              <div className="sticky top-0 bg-slate-900/95 border border-white/10 rounded-2xl p-3 flex items-center justify-between gap-2 z-10">
                <div className="truncate">
                  <h3 className="text-sm font-bold text-white truncate">{activeTimedExam.title}</h3>
                  <p className="text-[11px] text-slate-300">পরীক্ষা চলছে...</p>
                </div>
                <div className={`px-3 py-1.5 rounded-xl font-mono text-sm font-bold shrink-0 ${timedSecondsLeft <= 60 ? 'bg-rose-500/20 text-rose-300 border border-rose-400/30' : 'bg-indigo-500/20 text-indigo-300 border border-indigo-400/30'}`}>
                  ⏱️ {Math.floor(timedSecondsLeft / 60)}:{String(timedSecondsLeft % 60).padStart(2, '0')}
                </div>
              </div>

              {/* প্রশ্নের ছবি */}
              {activeTimedExam.image && (
                <div className="rounded-2xl overflow-hidden border border-white/10 bg-black/50 p-2">
                  <img src={activeTimedExam.image} alt="Exam Question" className="w-full h-auto rounded-xl object-contain" />
                </div>
              )}

              {/* উত্তর লেখার বক্স */}
              <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-3">
                <label className="text-xs font-bold text-indigo-300 block">আপনার উত্তর লিখুন:</label>
                <textarea
                  rows="4"
                  placeholder="এখানে উত্তর লিখুন (যেমন: ১. ক, ২. গ...)"
                  value={timedAnswerNote}
                  onChange={(e) => setTimedAnswerNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900/70 border border-white/10 text-xs text-white"
                />

                {/* উত্তরপত্রের ছবি আপলোড */}
                <div className="space-y-1.5">
                  <label className="text-[11px] text-slate-300 block">খাতার উত্তরপত্রের ছবি দিন (ঐচ্ছিক):</label>
                  <input
                    type="file"
                    accept="image/*"
                                          onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (file.size > 900 * 1024) {
                          showToast('⚠️ ছবিটি অনেক বড় (৯০০ KB-এর বেশি)। অনুগ্রহ করে একটু ছোট ছবি বা স্ক্রিনশট দিন।');
                          return;
                        }
                        const reader = new FileReader();
                        reader.onload = (ev) => {
                          setTimedAnswerImage(ev.target.result);
                        };
                        reader.readAsDataURL(file);
                      }}

                    className="text-[11px] text-slate-300 w-full"
                  />
                  {timedAnswerImage && (
                    <img
                      src={timedAnswerImage}
                      alt="Answer Preview"
                      className="w-full max-h-40 object-contain rounded-xl border border-white/10 bg-black/40"
                    />
                  )}
                </div>
              </div>

              <div className="flex gap-2 pb-6">
                <button
                  type="button"
                  onClick={() => handleSubmitTimedExam(activeTimedExam, false)}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-3 rounded-xl text-sm font-bold"
                >
                  ✅ উত্তর সাবমিট করুন
                </button>
              </div>
            </div>
          )}
</div>
        )}

        {/* ট্যাব ৪: TOOLS */}
        {activeTab === 'flashcards' && (
          <div className="space-y-4">
            <div className={`p-4 rounded-2xl border space-y-3 ${cardBg}`}>
              <h2 className="font-bold text-base flex items-center gap-2"><BookOpen className="w-5 h-5 text-emerald-400" /> AI স্টাডি জেনারেটর ও অডিও পডকাস্ট</h2>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'short_note', label: 'শর্ট নোট' },
                  { id: 'mind_map', label: 'Mind-Map' },
                  { id: 'mnemonics', label: 'Mnemonics' },
                  { id: 'lecture_notes', label: 'Lecture to Notes' },
                  { id: 'exam_suggestion', label: 'Exam Suggestion' },
                  { id: 'assignment_guide', label: 'Assignment Guide' },
                  { id: 'audio_podcast', label: '🎧 অডিও পডকাস্ট' },
                  { id: 'formula_sheet', label: 'সূত্র শিট' }
                ].map(t => (
                  <button key={t.id} onClick={() => setNoteType(t.id)} className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${noteType === t.id ? 'bg-emerald-600 text-white' : 'bg-slate-800/40 text-slate-400'}`}>{t.label}</button>
                ))}
              </div>
              <textarea rows="2" value={noteTopic} onChange={(e) => setNoteTopic(e.target.value)} placeholder="অধ্যায়ের নাম, লেকচার বা অ্যাসাইনমেন্টের বিষয় লিখুন..." className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${inputBg}`} />
              <button onClick={handleGenerateNotes} disabled={loadingNote} className="w-full bg-emerald-600 text-white py-2.5 rounded-xl text-xs font-bold">{loadingNote ? 'AI তৈরি করছে...' : '✨ তৈরি করুন'}</button>
              {generatedNote && (
                <div className="p-3 rounded-xl bg-slate-800/40 text-xs whitespace-pre-wrap space-y-2">
                  <p>{generatedNote}</p>
                  <div className="flex gap-3 pt-1">
                    <button onClick={() => handleSpeakText(generatedNote)} className="inline-flex items-center gap-1 text-indigo-400 font-bold"><Headphones className="w-3.5 h-3.5" /> শুনুন</button>
                    <button onClick={() => handleSaveAnswer(noteTopic || noteType, generatedNote)} className="inline-flex items-center gap-1 text-amber-400 font-bold"><Bookmark className="w-3.5 h-3.5" /> Save</button>
                    <button onClick={() => { navigator.clipboard.writeText(generatedNote); showToast("কপি হয়েছে!"); }} className="inline-flex items-center gap-1 text-emerald-400 font-bold"><Copy className="w-3.5 h-3.5" /> কপি</button>
                                        <button onClick={() => handleExportPrintPdf(noteTopic || 'স্টাডি নোট', generatedNote)} className="inline-flex items-center gap-1 text-rose-400 font-bold"><FileText className="w-3.5 h-3.5" /> PDF / প্রিন্ট</button>
                  </div>
                </div>
              )}
            </div>

            <div className={`p-4 rounded-2xl border space-y-2.5 ${cardBg}`}>
              <h3 className="text-sm font-bold text-sky-400 flex items-center gap-1.5"><Calculator className="w-4 h-4" /> সায়েন্টিফিক ক্যালকুলেটর ও ফর্মুলা শিট</h3>
              <div className="text-[11px] text-slate-400 bg-slate-800/40 p-2 rounded-xl">
                সূত্র: (a+b)² = a²+2ab+b² • sin²θ+cos²θ = 1 • v = u+at • E = mc²
              </div>
              <div className="flex gap-2">
                <input type="text" value={calcInput} onChange={(e) => setCalcInput(e.target.value)} placeholder="যেমন: sin(0.5) + sqrt(144) + 2^3" className={`flex-1 rounded-xl border px-3 py-2 text-xs outline-none ${inputBg}`} />
                <button onClick={handleEvalCalculator} className="bg-sky-600 text-white px-4 py-2 rounded-xl text-xs font-bold">=</button>
              </div>
              <div className="text-sm font-extrabold text-sky-300">ফলাফল: {calcResult}</div>
            </div>

            <div className={`p-4 rounded-2xl border space-y-2.5 ${cardBg}`}>
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-bold text-violet-400 flex items-center gap-1.5"><PenTool className="w-4 h-4" /> স্মার্ট হোয়াইটবোর্ড (রাফ খাতা)</h3>
                <button onClick={() => setShowWhiteboard(!showWhiteboard)} className="text-xs bg-violet-600/20 text-violet-300 px-2.5 py-1 rounded-lg font-bold">
                  {showWhiteboard ? 'লুকান' : 'বোর্ড খুলুন'}
                </button>
              </div>
              {showWhiteboard && (
                <div className="space-y-2">
                  <canvas
                    ref={canvasRef}
                    width={320}
                    height={170}
                    style={{ touchAction: 'none' }}
                    className="w-full bg-slate-950 rounded-xl border border-slate-700"
                    onMouseDown={(e) => { isDrawingRef.current = true; const r = canvasRef.current.getBoundingClientRect(); const ctx = canvasRef.current.getContext('2d'); ctx.beginPath(); ctx.moveTo(e.clientX - r.left, e.clientY - r.top); }}
                    onMouseMove={(e) => { if (!isDrawingRef.current) return; const r = canvasRef.current.getBoundingClientRect(); const ctx = canvasRef.current.getContext('2d'); ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5; ctx.lineTo(e.clientX - r.left, e.clientY - r.top); ctx.stroke(); }}
                    onMouseUp={() => { isDrawingRef.current = false; }}
                    onTouchStart={(e) => { isDrawingRef.current = true; const r = canvasRef.current.getBoundingClientRect(); const t = e.touches[0]; const ctx = canvasRef.current.getContext('2d'); ctx.beginPath(); ctx.moveTo(t.clientX - r.left, t.clientY - r.top); }}
                    onTouchMove={(e) => { if (!isDrawingRef.current) return; const r = canvasRef.current.getBoundingClientRect(); const t = e.touches[0]; const ctx = canvasRef.current.getContext('2d'); ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5; ctx.lineTo(t.clientX - r.left, t.clientY - r.top); ctx.stroke(); }}
                    onTouchEnd={() => { isDrawingRef.current = false; }}
                  />
                  <button onClick={() => canvasRef.current?.getContext('2d').clearRect(0, 0, 320, 170)} className="text-xs text-rose-400 font-bold">বোর্ড পরিষ্কার করুন</button>
                </div>
              )}
            </div>

            <div className={`p-4 rounded-2xl border ${cardBg}`}>
              <h2 className="font-bold text-base flex items-center gap-2 mb-3"><Layers className="w-5 h-5 text-violet-400" /> AI Smart Flashcards</h2>
              <div className="flex gap-2 mb-3">
                <input type="text" value={flashTopic} onChange={(e) => setFlashTopic(e.target.value)} placeholder="বিষয়ের নাম লিখুন..." className={`flex-1 rounded-xl border px-3.5 py-2 text-xs outline-none ${inputBg}`} />
                <button onClick={handleGenerateFlashcards} disabled={loadingFlash} className="bg-violet-600 text-white px-4 py-2 rounded-xl text-xs font-semibold">{loadingFlash ? '...' : 'তৈরি'}</button>
              </div>
              {flashcards.length > 0 && (
                <div className="space-y-2">
                  <div onClick={() => setIsFlipped(!isFlipped)} className={`min-h-[130px] p-5 rounded-2xl border-2 cursor-pointer flex flex-col items-center justify-center text-center ${isFlipped ? 'border-violet-500 bg-violet-600/15' : cardBg}`}>
                    <span className="text-[11px] font-bold text-violet-400 mb-1">{isFlipped ? 'উত্তর' : `কার্ড ${cardIndex + 1} / ${flashcards.length} (ট্যাপ করুন)`}</span>
                    <p className="text-sm font-semibold">{cleanAiOutput(isFlipped ? flashcards[cardIndex].back : flashcards[cardIndex].front)}</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => { setIsFlipped(false); setCardIndex(p => p === 0 ? flashcards.length - 1 : p - 1); }} className={`flex-1 py-2 rounded-xl border text-xs font-semibold ${cardBg}`}>আগেরটি</button>
                    <button onClick={() => { setIsFlipped(false); setCardIndex(p => (p + 1) % flashcards.length); }} className={`flex-1 py-2 rounded-xl border text-xs font-semibold ${cardBg}`}>পরেরটি</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
        {/* ট্যাব ৫: MY ID */}
        {activeTab === 'profile' && (
          <div className="space-y-4">
            {!lcUser ? (
  <div className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${cardBg}`}>
    <div>
      <h3 className="text-xs font-bold text-blue-500">Language Classroom পোর্টাল</h3>
      <p className="text-[11px] text-slate-400 mt-0.5">সদস্য হলে নম্বর দিয়ে আবেদন করুন অথবা রোল ও পাসওয়ার্ড দিয়ে লগইন করুন।</p>
    </div>
    <button onClick={() => setShowLcPortalModal(true)} className="shrink-0 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">
      Login / Apply
    </button>
  </div>
) : (
  <div className="space-y-3">
                              {/* ১. প্রিন্ট-রেডি PVC ডিজিটাল আইডি কার্ড (নিজের ছবি আপলোড ও Language Classroom লোগোসহ) */}
              <div className="space-y-3 max-w-sm mx-auto">
                {/* কার্ডের ছবি পরিবর্তন ও উল্টানোর কন্ট্রোল বার (প্রিন্টে আসবে না) */}
                <div className="flex items-center justify-between gap-2 px-1 no-print-btn">
                  <label className="cursor-pointer text-[11px] font-bold px-2.5 py-1 rounded-lg bg-emerald-600/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600/25 transition flex items-center gap-1">
                    📷 ছবি বসান / বদলান
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = (ev) => {
                          const img = new Image();
                          img.onload = async () => {
                            const canvas = document.createElement('canvas');
                            const size = 240;
                            canvas.width = size;
                            canvas.height = size;
                            const ctx = canvas.getContext('2d');
                            const minSide = Math.min(img.width, img.height);
                            const sx = (img.width - minSide) / 2;
                            const sy = (img.height - minSide) / 2;
                            ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
                            const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
                            const updatedUser = { ...lcUser, customPhoto: dataUrl };
                            setLcUser(updatedUser);
                            localStorage.setItem('edunexus_lc_secure_user', JSON.stringify(updatedUser));
                            try {
                              await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'lc_portal_users', lcUser.id), {
                                customPhoto: dataUrl
                              });
                            } catch {}
                            showToast("✅ ID কার্ডের ছবি আপডেট হয়েছে!");
                          };
                          img.src = ev.target.result;
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      const backEl = document.getElementById('id-card-back-face');
                      const frontEl = document.getElementById('id-card-front-face');
                      if (backEl && frontEl) {
                        const isBackHidden = backEl.classList.contains('hidden');
                        if (isBackHidden) {
                          frontEl.classList.add('hidden');
                          backEl.classList.remove('hidden');
                        } else {
                          backEl.classList.add('hidden');
                          frontEl.classList.remove('hidden');
                        }
                      }
                    }}
                    className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-blue-600/15 text-blue-400 border border-blue-500/30 hover:bg-blue-600/25 transition"
                  >
                    🔄 কার্ড উল্টান (Front/Back)
                  </button>
                </div>

                {/* প্রিন্টেবল র‍্যাপার (প্রিন্ট করলে দুই পিঠ পাশাপাশি ছাপা হবে) */}
                <div id="printable-id-card-wrapper" className="flex flex-col md:flex-row items-center justify-center gap-5">
  {/* ================= সামনের পিঠ (FRONT SIDE - অফিশিয়াল ডিজাইন অনুযায়ী) ================= */}
<div
  id="id-card-front-face"
  className="pvc-card-face relative w-[310px] h-[495px] bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200/90 overflow-hidden flex flex-col justify-between p-4"
>
  {/* উপরের প্রিমিয়াম স্ট্রিপ */}
  <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-[#1D2088] via-blue-600 to-[#D32F2F]" />

  {/* হালকা ব্যাকগ্রাউন্ড গ্লো */}
  <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-blue-500/10 blur-2xl pointer-events-none" />
  <div className="absolute -bottom-10 -left-10 w-32 h-32 rounded-full bg-rose-500/10 blur-2xl pointer-events-none" />

  {/* উপরের হেডার ও লোগো */}
  <div className="relative flex items-start justify-between gap-2 pt-2 pb-2 border-b border-slate-200/80">
      <div className="w-16 h-11 rounded-lg border border-slate-200 p-0.5 bg-white shadow-sm shrink-0 overflow-hidden flex items-center justify-center">
    <img
      src="/IMG_20261215_201328.jpg"
      alt="Language Classroom"
      className="w-full h-full object-contain rounded-[4px]"
    />
  </div>
    <div className="text-right flex-1 min-w-0">
      <h3 className="text-[17px] font-extrabold text-[#1D2088] leading-tight tracking-tight">Language Classroom</h3>
      <p className="text-[8.5px] font-semibold text-[#D32F2F] italic mt-0.5">(A Platform to Learn and Practice Languages)</p>
    </div>
  </div>

  {/* মাঝখানের ছবি ও ডানপাশে খাড়া STUDENT/TEACHER লেখা */}
  <div className="relative flex items-center justify-center gap-2.5 my-2">
    <div className="p-1 rounded-2xl bg-gradient-to-tr from-[#1D2088] via-blue-500 to-[#D32F2F] shadow-lg">
      <div className="w-[144px] h-[170px] rounded-[12px] overflow-hidden bg-slate-100 flex items-center justify-center">
        <img
          src={lcUser.customPhoto || user?.photoURL || '/logo.png'}
          alt={lcUser.name}
          className="w-full h-full object-cover"
        />
      </div>
    </div>
    <div className="h-[170px] flex items-center justify-center bg-[#1D2088]/5 border border-[#1D2088]/15 rounded-xl px-1.5">
      <div
        className="text-[18px] font-black text-[#1D2088] tracking-[0.22em] leading-none"
        style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
      >
        {lcUser.role === 'Teacher' ? 'TEACHER' : 'STUDENT'}
      </div>
    </div>
  </div>

  {/* আইডি কার্ড টাইটেল, নাম ও সেশন */}
  <div className="relative text-center space-y-1 z-10">
    <span className="inline-block px-3 py-0.5 rounded-full bg-rose-50 border border-rose-200/80 text-[10px] font-extrabold text-[#D32F2F] tracking-[0.2em] uppercase">
      IDENTITY CARD
    </span>
    <h4 className="text-[15px] font-black text-slate-950 uppercase tracking-tight leading-snug px-1 pt-0.5">
      {lcUser.name}
    </h4>
    <p className="text-[12px] font-bold text-slate-600">
      Year: <span className="text-slate-900 font-extrabold">{lcUser.session || '2026-27'}</span>
    </p>
  </div>

  {/* নিচের সিঁড়ি প্যাটার্ন ও Founder & Chairman স্বাক্ষর */}
  <div className="relative flex items-end justify-between pt-3 mt-1 border-t border-dashed border-slate-200">
    {/* বাম নিচের নীল সিঁড়ি ব্লক ডিজাইন */}
    <div className="flex items-end gap-0.5 pb-1">
      <div className="flex flex-col gap-0.5">
        <span className="w-3.5 h-3.5 bg-sky-500 rounded-[2px]" />
        <span className="w-3.5 h-3.5 bg-[#1D2088] rounded-[2px]" />
        <span className="w-3.5 h-3.5 bg-sky-500 rounded-[2px]" />
      </div>
      <div className="flex flex-col gap-0.5">
        <span className="w-3.5 h-3.5 bg-[#1D2088] rounded-[2px]" />
        <span className="w-3.5 h-3.5 bg-blue-950 rounded-[2px]" />
      </div>
      <span className="w-3.5 h-3.5 bg-sky-500 rounded-[2px]" />
    </div>

    {/* ডান নিচের Founder & Chairman স্বাক্ষর */}
    <div className="text-center pr-1 min-w-[135px]">
      <div
        className="text-[21px] leading-none text-[#1D2088] pb-1"
        style={{ fontFamily: "'Great Vibes', 'Brush Script MT', 'Georgia', cursive, serif" }}
      >
        Supanul Islam Supan
      </div>
      <div className="w-full h-[1.5px] bg-gradient-to-r from-transparent via-[#1D2088] to-transparent" />
      <p className="text-[10px] font-extrabold text-slate-900 mt-1">Founder &amp; Chairman</p>
    </div>
  </div>
</div>

  {/* ================= পেছনের পিঠ (BACK SIDE - অফিশিয়াল ডিজাইন অনুযায়ী) ================= */}
  <div
    id="id-card-back-face"
    className="pvc-card-face hidden md:flex relative w-[310px] h-[495px] bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-300 overflow-hidden flex-col justify-between p-4 select-none"
  >
    {/* ওপরের শিরোনাম */}
    <div className="text-center border-b border-[#1D2088]/20 pb-2">
      <h3 className="text-[17px] font-extrabold text-[#1D2088] leading-tight">Language Classroom</h3>
      <p className="text-[8.5px] font-semibold text-[#D32F2F] italic mt-0.5">(A Platform to Learn and Practice Languages)</p>
    </div>

    {/* শিক্ষার্থীর বিস্তারিত তথ্যের তালিকা */}
    <div className="text-[11px] space-y-1.5 my-auto py-2">
      <div className="grid grid-cols-[88px_10px_1fr] items-baseline">
        <span className="font-bold text-slate-700">Name</span>
        <span>:</span>
        <span className="font-extrabold text-slate-950">{lcUser.name}</span>
      </div>
      <div className="grid grid-cols-[88px_10px_1fr] items-baseline">
        <span className="font-bold text-slate-700">Father's Name</span>
        <span>:</span>
        <span className="font-semibold text-slate-900">{lcUser.fatherName || 'N/A'}</span>
      </div>
      <div className="grid grid-cols-[88px_10px_1fr] items-baseline">
        <span className="font-bold text-slate-700">Session</span>
        <span>:</span>
        <span className="font-semibold text-slate-900">{lcUser.session || '2026-2027'}</span>
      </div>
      <div className="grid grid-cols-[88px_10px_1fr] items-baseline">
        <span className="font-bold text-slate-700">ID No</span>
        <span>:</span>
        <span className="font-extrabold text-[#1D2088]">{lcUser.roll}</span>
      </div>
      <div className="grid grid-cols-[88px_10px_1fr] items-baseline">
        <span className="font-bold text-slate-700">Group</span>
        <span>:</span>
        <span className="font-semibold text-slate-900">{lcUser.batch || 'General'}</span>
      </div>
      <div className="grid grid-cols-[88px_10px_1fr] items-baseline">
        <span className="font-bold text-slate-700">Village</span>
        <span>:</span>
        <span className="font-semibold text-slate-900">{lcUser.village || 'Brahmanbaria'}</span>
      </div>
      <div className="grid grid-cols-[88px_10px_1fr] items-baseline">
        <span className="font-bold text-slate-700">P.O &amp; P.S</span>
        <span>:</span>
        <span className="font-semibold text-slate-900">{lcUser.poPs || 'Brahmanbaria'}</span>
      </div>
      <div className="grid grid-cols-[88px_10px_1fr] items-baseline">
        <span className="font-bold text-slate-700">Dist</span>
        <span>:</span>
        <span className="font-semibold text-slate-900">{lcUser.district || 'Brahmanbaria'}</span>
      </div>
      <div className="grid grid-cols-[88px_10px_1fr] items-baseline">
        <span className="font-bold text-slate-700">Mobile</span>
        <span>:</span>
        <span className="font-bold text-slate-900">{lcUser.phone}</span>
      </div>
      <div className="grid grid-cols-[88px_10px_1fr] items-baseline">
        <span className="font-bold text-slate-700">Valid Date</span>
        <span>:</span>
        <span className="font-extrabold text-emerald-700">{lcUser.validDate || 'December 2027'}</span>
      </div>
    </div>
    {/* নিচের অফিসিয়াল ক্যাম্পাস ঠিকানা */}
    <div className="border-t-2 border-[#1D2088] pt-2 text-[9px] leading-snug text-slate-800 space-y-0.5">
      <p className="font-extrabold text-[#D32F2F] uppercase">Address:</p>
      <p className="font-bold">CAMPUS: "Hira Manzil", 708-709, East Medda, Brahmanbaria-3400, Bangladesh.</p>
      <p><span className="font-bold">Mobile:</span> 01711111906, 01818184162</p>
      <p><span className="font-bold">Email:</span> m.islamnipu@gmail.com, supan.irscb@gmail.com</p>
      <p className="font-bold text-[#1D2088]">YouTube: English Pioneer / Language Classroom</p>
    </div>
  </div>
</div>
                {/* ২. আলাদা একাডেমিক ও বেতন ড্যাশবোর্ড (ID কার্ডের বাইরে, প্রিন্টে আসবে না) */}
                <div className={`p-3 rounded-2xl border space-y-2 no-print-btn ${cardBg}`}>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 rounded-xl bg-slate-900/50 border border-slate-800">
                      <p className="text-[10px] text-slate-400">বেতন / ফি</p>
                      <p className={`text-xs font-extrabold mt-0.5 ${lcUser.feeStatus?.includes('Paid') ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {lcUser.feeStatus}
                      </p>
                      {lcUser.lastPaidMonth && <p className="text-[9px] text-slate-400">{lcUser.lastPaidMonth}</p>}
                    </div>
                    <div className="p-2 rounded-xl bg-slate-900/50 border border-slate-800">
                      <p className="text-[10px] text-slate-400">উপস্থিতি</p>
                      <p className="text-xs font-extrabold text-blue-400 mt-0.5">{lcUser.attendance || '100%'}</p>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-900/50 border border-slate-800">
                      <p className="text-[10px] text-slate-400">রেজাল্ট / গ্রেড</p>
                      <p className="text-xs font-extrabold text-purple-400 mt-0.5">{lcUser.resultGrade || 'N/A'}</p>
                    </div>
                  </div>
                  {lcUser.officialNote && (
                    <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[11px] text-blue-300">
                      📌 <b>অফিসিয়াল নোটিশ:</b> {lcUser.officialNote}
                    </div>
                  )}
                </div>
              </div>


    <div className="grid grid-cols-3 gap-2">
      <button onClick={() => window.print()} className="py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">ID প্রিন্ট / Save</button>
      <a
        href={`https://language-classroom-e-dyw6.bolt.host/?roll=${encodeURIComponent(lcUser.roll)}&name=${encodeURIComponent(lcUser.name)}&role=${encodeURIComponent(lcUser.role)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold text-center"
      >
        Open Classroom
      </a>
      <button
        onClick={() => { setLcUser(null); localStorage.removeItem('edunexus_lc_secure_user'); showToast("লগআউট হয়েছে"); }}
        className="py-2 rounded-xl border border-rose-500/40 text-rose-400 text-xs font-bold"
      >
        Logout
      </button>
    </div>

    <form onSubmit={handleChangeOwnLcPassword} className={`p-3.5 rounded-2xl border space-y-2 ${cardBg}`}>
      <h4 className="text-xs font-bold text-slate-300">🔒 নিজের পাসওয়ার্ড পরিবর্তন করুন</h4>
      <div className="grid grid-cols-2 gap-2">
        <input type="password" placeholder="বর্তমান পাসওয়ার্ড" value={oldPass} onChange={(e) => setOldPass(e.target.value)} className={`px-3 py-2 rounded-xl border text-xs ${inputBg}`} required />
        <input type="password" placeholder="নতুন পাসওয়ার্ড" value={newPass} onChange={(e) => setNewPass(e.target.value)} className={`px-3 py-2 rounded-xl border text-xs ${inputBg}`} required />
      </div>
      <button type="submit" className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold">
        পাসওয়ার্ড আপডেট করুন
      </button>
    </form>
  </div>
)}
            <div className="grid grid-cols-4 gap-2">
              <div className={`p-2.5 rounded-2xl border text-center ${cardBg}`}><Trophy className="w-4 h-4 text-amber-400 mx-auto mb-1" /><div className="text-sm font-bold">{xp}</div><div className="text-[9px] text-slate-400">মোট XP</div></div>
              <div className={`p-2.5 rounded-2xl border text-center ${cardBg}`}><ClipboardCheck className="w-4 h-4 text-emerald-400 mx-auto mb-1" /><div className="text-sm font-bold">{myAttendancePercent}%</div><div className="text-[9px] text-slate-400">উপস্থিতি</div></div>
              <div className={`p-2.5 rounded-2xl border text-center ${cardBg}`}><GraduationCap className="w-4 h-4 text-sky-400 mx-auto mb-1" /><div className="text-sm font-bold">{syllabusProgressPct}%</div><div className="text-[9px] text-slate-400">সিলেবাস</div></div>
              <div className={`p-2.5 rounded-2xl border text-center ${cardBg}`}><Shield className="w-4 h-4 text-indigo-400 mx-auto mb-1" /><div className="text-xs font-bold uppercase">{currentRole}</div><div className="text-[9px] text-slate-400">মোড</div></div>
            </div>

            <div className={`p-4 rounded-2xl border space-y-2.5 ${cardBg}`}>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-indigo-400 flex items-center gap-1.5"><Target className="w-4 h-4" /> Exam Countdown ও AI প্ল্যানার</h3>
                {daysToTargetExam !== null && <span className="bg-rose-500/20 text-rose-300 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full">বাকি {daysToTargetExam} দিন</span>}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="text" value={targetExam.name} onChange={(e) => setTargetExam({ ...targetExam, name: e.target.value })} placeholder="পরীক্ষার নাম" className={`rounded-xl border px-3 py-1.5 text-xs ${inputBg}`} />
                <input type="date" value={targetExam.date} onChange={(e) => setTargetExam({ ...targetExam, date: e.target.value })} className={`rounded-xl border px-3 py-1.5 text-xs ${inputBg}`} />
              </div>
              <button onClick={handleGenerateStudyPlan} disabled={loadingPlan} className="w-full bg-indigo-600 text-white py-2 rounded-xl text-xs font-bold">
                {loadingPlan ? 'AI রুটিন তৈরি করছে...' : '✨ AI দিয়ে প্রস্তুতির রুটিন বানান'}
              </button>
              {studyPlan && <div className="p-3 rounded-xl bg-slate-800/40 text-xs whitespace-pre-wrap">{studyPlan}</div>}
            </div>

            <div className={`p-4 rounded-2xl border space-y-2.5 ${cardBg}`}>
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-bold text-sky-400">📚 Syllabus Progress ও স্পেসড রিভিশন</h3>
                <span className="text-xs font-bold text-sky-300">{syllabusProgressPct}%</span>
              </div>
              <div className="flex gap-2">
                <input type="text" value={syllabusInput} onChange={(e) => setSyllabusInput(e.target.value)} placeholder="নতুন অধ্যায় যোগ করুন..." className={`flex-1 rounded-xl border px-3 py-1.5 text-xs outline-none ${inputBg}`} />
                <button
                  onClick={() => {
                    if (!syllabusInput.trim()) return;
                    setSyllabusItems([...syllabusItems, { id: Date.now(), title: syllabusInput.trim(), done: false, nextRevision: '৩ ও ৭ দিন পর' }]);
                    setSyllabusInput('');
                  }}
                  className="bg-sky-600 text-white px-3 py-1.5 rounded-xl text-xs font-bold"
                >
                  + যোগ
                </button>
              </div>
              {syllabusItems.map(item => (
                <div key={item.id} className="flex items-center justify-between text-xs p-2 rounded-xl bg-slate-800/30">
                  <button
                    onClick={() => {
                      setSyllabusItems(syllabusItems.map(s => s.id === item.id ? { ...s, done: !s.done, nextRevision: !s.done ? '৭ দিন পর রিভিশন' : 'আগামীকাল' } : s));
                      if (!item.done) addXp(15);
                    }}
                    className={`flex items-center gap-2 text-left flex-1 ${item.done ? 'line-through text-slate-400' : ''}`}
                  >
                    <CheckCircle2 className={`w-4 h-4 shrink-0 ${item.done ? 'text-emerald-400' : 'text-slate-500'}`} />
                    <span>{item.title}</span>
                  </button>
                  <span className="text-[10px] text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded-full">⏰ {item.nextRevision}</span>
                </div>
              ))}
            </div>
            <div className={`p-4 rounded-2xl border space-y-2.5 ${cardBg}`}>
              <h3 className="text-sm font-bold text-amber-400 flex items-center gap-1.5"><Bookmark className="w-4 h-4" /> Saved Answers ({savedAnswers.length}টি)</h3>
              {savedAnswers.length === 0 ? <p className="text-xs text-slate-400">AI-এর যেকোনো গুরুত্বপূর্ণ উত্তরে Save চাপলে এখানে জমা থাকবে।</p> : savedAnswers.map(sa => (
                <div key={sa.id} className="p-3 rounded-xl bg-slate-800/40 text-xs space-y-1">
                  <div className="flex justify-between font-bold text-amber-300">
                    <span>{sa.title} ({sa.date})</span>
                    <button onClick={() => setSavedAnswers(savedAnswers.filter(x => x.id !== sa.id))} className="text-rose-400"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                  <p className="whitespace-pre-wrap text-slate-200">{sa.text}</p>
                </div>
              ))}
            </div>

            <div className={`p-4 rounded-2xl border space-y-2.5 ${cardBg}`}>
              <h3 className="text-sm font-bold text-emerald-400 flex items-center gap-1.5"><CheckSquare className="w-4 h-4" /> আজকের পড়ার লক্ষ্য (+15 XP)</h3>
              <form onSubmit={handleAddTodo} className="flex gap-2">
                <input type="text" value={todoInput} onChange={(e) => setTodoInput(e.target.value)} placeholder="নতুন টার্গেট লিখুন..." className={`flex-1 rounded-xl border px-3 py-1.5 text-xs outline-none ${inputBg}`} />
                <button type="submit" className="bg-emerald-600 text-white px-3 py-1.5 rounded-xl text-xs font-bold"><Plus className="w-4 h-4" /></button>
              </form>
              <div className="space-y-1.5">
                {todos.map(t => (
                  <div key={t.id} className="flex items-center justify-between text-xs p-2 rounded-xl bg-slate-800/30">
                    <button onClick={() => handleToggleTodo(t.id)} className={`flex items-center gap-2 text-left flex-1 ${t.done ? 'line-through text-slate-500' : ''}`}><CheckCircle2 className={`w-4 h-4 shrink-0 ${t.done ? 'text-emerald-400' : 'text-slate-500'}`} /><span>{t.text}</span></button>
                    <button onClick={() => setTodos(prev => prev.filter(item => item.id !== t.id))} className="text-rose-400 ml-2"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                ))}
              </div>
            </div>

            {user ? (
              <form onSubmit={handleSaveProfile} className={`p-4 rounded-2xl border space-y-3 ${cardBg}`}>
                <h2 className="font-bold text-base flex items-center gap-2"><Edit3 className="w-4 h-4 text-indigo-400" /> প্রোফাইল ও ছবি Edit করুন</h2>
                <div className="flex items-center gap-4">
                  <img src={editPhoto || '/logo.png'} alt="Profile" className="w-16 h-16 rounded-full object-cover border-2 border-indigo-500 bg-white" />
                  <label className="bg-indigo-600/20 text-indigo-300 border border-indigo-500/40 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer">নতুন ছবি দিন<input type="file" accept="image/*" onChange={handleProfilePhotoChange} className="hidden" /></label>
                </div>
                <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="আপনার নাম" className={`w-full rounded-xl border px-3 py-2 text-sm ${inputBg}`} />
                <input type="text" value={editBio} onChange={(e) => setEditBio(e.target.value)} placeholder="পরিচিতি / শ্রেণি (Bio)" className={`w-full rounded-xl border px-3 py-2 text-sm ${inputBg}`} />
                <button type="submit" disabled={savingProfile} className="w-full bg-indigo-600 text-white py-2.5 rounded-xl text-sm font-bold">{savingProfile ? 'সেভ হচ্ছে...' : 'প্রোফাইল সেভ করুন'}</button>
              </form>
            ) : (
              <div className={`p-6 rounded-2xl border text-center space-y-3 ${cardBg}`}><p className="text-sm">প্রোফাইল ও ক্লাসরুম ব্যবহার করতে Google Sign In করুন।</p><button onClick={handleGoogleSignIn} className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold">Google Sign In</button></div>
            )}

            {mistakes.length > 0 && (
              <div className={`p-4 rounded-2xl border space-y-2.5 ${cardBg}`}>
                <h3 className="text-sm font-bold text-rose-400 flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> ভুল প্রশ্নের খাতা ({mistakes.length}টি)</h3>
                {mistakes.map(m => (
                  <div key={m.id} className="p-3 rounded-xl bg-slate-800/40 text-xs space-y-1">
                    <p className="font-bold">{m.question}</p><p className="text-rose-400">আপনার উত্তর: {m.yourAnswer}</p><p className="text-emerald-400">সঠিক উত্তর: {m.correctAnswer}</p>
                    {m.explanation && <p className="text-slate-300 pt-1">{cleanAiOutput(m.explanation)}</p>}
                    <button onClick={() => handleExplainMistake(m)} className="text-indigo-400 font-bold pt-1">{explainingMistakeId === m.id ? 'AI লিখছে...' : '✨ AI দিয়ে সহজে বুঝুন'}</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
      {/* মেম্বার ডিটেইলস ও এডিট মডাল */}
      {editingLcMember && (
        <div onClick={() => setEditingLcMember(null)} className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl space-y-3 max-h-[90vh] overflow-y-auto ${cardBg}`}>
            <div className="flex items-center justify-between border-b border-slate-700/40 pb-2.5">
              <div>
                <h3 className="text-sm font-bold text-blue-400">
                  {editingLcMember.name} ({editingLcMember.role})
                </h3>
                <p className="text-[11px] text-slate-400">📱 মোবাইল: {editingLcMember.phone}</p>
              </div>
              <button onClick={() => setEditingLcMember(null)} className="text-slate-400 hover:text-rose-500">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* কেবল Host পাসওয়ার্ড দেখতে পাবেন */}
            {isHost && editingLcMember.password && (
              <div className="text-[11px] text-amber-300 bg-amber-500/10 px-3 py-1.5 rounded-xl border border-amber-500/20 flex items-center justify-between">
                <span>🔑 বর্তমান পাসওয়ার্ড (শুধু Host):</span>
                <b className="select-all text-xs">{editingLcMember.password}</b>
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const fd = new FormData(e.target);
                  const updaterName = userProfile?.displayName || user?.displayName || 'Admin';
                  const updatePayload = {
                    status: 'approved',
                    name: fd.get('name') || editingLcMember.name,
                    phone: fd.get('phone') || editingLcMember.phone,
                    roll: fd.get('roll'),
                    course: fd.get('course') || (editingLcMember.role === 'Teacher' ? 'Faculty' : 'Language Course'),
                    feeStatus: fd.get('feeStatus'),
                    lastPaidMonth: fd.get('lastPaidMonth'),
                    officialNote: fd.get('officialNote'),
                    updatedBy: `${updaterName} (${isHost ? 'Host' : 'Teacher'})`
                  };

                 if (editingLcMember.role !== 'Teacher') {
  updatePayload.batch = fd.get('batch');
  updatePayload.session = fd.get('session') || '2026-2027';
  updatePayload.attendance = fd.get('attendance');
  updatePayload.resultGrade = fd.get('resultGrade');
  updatePayload.fatherName = fd.get('fatherName') || '';
  updatePayload.village = fd.get('village') || '';
  updatePayload.poPs = fd.get('poPs') || 'Brahmanbaria';
  updatePayload.district = fd.get('district') || 'Brahmanbaria';
  updatePayload.validDate = fd.get('validDate') || 'December 2027';
  updatePayload.schoolName = fd.get('schoolName') || editingLcMember.schoolName || '';
}

                  if (isHost && fd.get('password')) {
                    updatePayload.password = fd.get('password');
                  } else if (!editingLcMember.password && editingLcMember.phone) {
                    updatePayload.password = editingLcMember.phone.slice(-4);
                  }

                  await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'lc_portal_users', editingLcMember.id), updatePayload);
                  showToast(`✅ ${updatePayload.name}-এর তথ্য সেভ হয়েছে!`);
                  setEditingLcMember(null);
                } catch (err) {
                  showToast("❌ সেভ এরর: " + err.message);
                }
              }}
              className="grid grid-cols-2 gap-2 text-xs"
            >
              <div className="col-span-2 grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">নাম</label>
                  <input name="name" defaultValue={editingLcMember.name} required className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] ${inputBg}`} />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">মোবাইল নম্বর</label>
                  <input name="phone" defaultValue={editingLcMember.phone} required className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] ${inputBg}`} />
                </div>
              </div>

              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">
                  {editingLcMember.role === 'Teacher' ? 'টিচার আইডি (অটো)' : 'রোল নম্বর (অটো)'}
                </label>
                <input
                  name="roll"
                  defaultValue={editingLcMember.roll || generateNextLcRoll(editingLcMember.role)}
                  required
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] font-bold text-blue-400 ${inputBg}`}
                />
              </div>

              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">
                  {editingLcMember.role === 'Teacher' ? 'বিষয় / পদবি' : 'কোর্স'}
                </label>
                <input
                  name="course"
                  defaultValue={editingLcMember.course || ''}
                  placeholder={editingLcMember.role === 'Teacher' ? 'Senior Teacher' : 'Spoken English'}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] ${inputBg}`}
                />
              </div>

              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">
                  {editingLcMember.role === 'Teacher' ? 'সম্মানী / বেতন' : 'বেতন / ফি'}
                </label>
                <input
                  name="feeStatus"
                  defaultValue={editingLcMember.feeStatus === 'Pending' ? '' : editingLcMember.feeStatus}
                  placeholder="Paid / Due ৳৫০০"
                  required
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] ${inputBg}`}
                />
              </div>

              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">মাসের নাম</label>
                <input
                  name="lastPaidMonth"
                  defaultValue={editingLcMember.lastPaidMonth || ''}
                  placeholder="ডিসেম্বর ২০২৬"
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] ${inputBg}`}
                />
              </div>

              {editingLcMember.role !== 'Teacher' && (
                <>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">ব্যাচ নাম</label>
                    <input
                      name="batch"
                      defaultValue={editingLcMember.batch === 'Pending' ? '' : editingLcMember.batch}
                      placeholder="Batch-A"
                      required
                      className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] ${inputBg}`}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">সেশন</label>
                    <input
                      name="session"
                      defaultValue={editingLcMember.session || '2026-2027'}
                      className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] ${inputBg}`}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">উপস্থিতি (%)</label>
                    <input
                      name="attendance"
                      defaultValue={editingLcMember.attendance || '100%'}
                      className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] ${inputBg}`}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">রেজাল্ট / গ্রেড</label>
                    <input
                      name="resultGrade"
                      defaultValue={editingLcMember.resultGrade || 'N/A'}
                      className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] ${inputBg}`}
                    />
                  </div>
                  <div>
  <label className="text-[10px] text-slate-400 block mb-0.5">বাবার নাম (Father's Name)</label>
  <input
    name="fatherName"
    defaultValue={editingLcMember.fatherName || ''}
    placeholder="যেমন: Supanul Islam"
    className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] ${inputBg}`}
  />
</div>
<div>
  <label className="text-[10px] text-slate-400 block mb-0.5">গ্রাম / ঠিকানা (Village)</label>
  <input
    name="village"
    defaultValue={editingLcMember.village || ''}
    placeholder="যেমন: 709, Medda"
    className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] ${inputBg}`}
  />
</div>
<div>
  <label className="text-[10px] text-slate-400 block mb-0.5">ডাকঘর ও থানা (P.O & P.S)</label>
  <input
    name="poPs"
    defaultValue={editingLcMember.poPs || 'Brahmanbaria'}
    placeholder="Brahmanbaria"
    className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] ${inputBg}`}
  />
</div>
<div>
  <label className="text-[10px] text-slate-400 block mb-0.5">জেলা (District)</label>
  <input
    name="district"
    defaultValue={editingLcMember.district || 'Brahmanbaria'}
    placeholder="Brahmanbaria"
    className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] ${inputBg}`}
  />
</div>
<div className="col-span-2">
  <label className="text-[10px] text-slate-400 block mb-0.5">কার্ডের মেয়াদ (Valid Date)</label>
  <input
    name="validDate"
    defaultValue={editingLcMember.validDate || 'December 2027'}
    placeholder="December 2027"
    className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] ${inputBg}`}
  />
</div>
                </>
              )}
                  {editingLcMember.role !== 'Teacher' && (
                    <div className="col-span-2 p-2.5 rounded-xl border border-amber-500/30 bg-slate-800/50 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-[10px] text-amber-400 font-bold block">
                          🏫 শিক্ষার্থীর স্কুল / প্রতিষ্ঠান (School Name)
                        </label>
                        {canManageSchools && (
                          <button
                            type="button"
                            onClick={() => setShowAddSchoolModal(true)}
                            className="px-2 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-extrabold transition shrink-0"
                          >
                            + Add School
                          </button>
                        )}
                      </div>

                      <input
                        name="schoolName"
                        value={editingLcMember.schoolName || ''}
                        onChange={(e) =>
                          setEditingLcMember((prev) => ({ ...prev, schoolName: e.target.value }))
                        }
                        placeholder="তালিকা থেকে স্কুল সিলেক্ট করুন বা + Add School চাপুন"
                        className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold ${inputBg}`}
                      />

                      {schoolsList.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {schoolsList.map((school) => {
                            const isSelected = editingLcMember.schoolName === school.name;
                            return (
                              <button
                                key={school.id}
                                type="button"
                                onClick={() =>
                                  setEditingLcMember((prev) => ({ ...prev, schoolName: school.name }))
                                }
                                className={`px-2 py-1 rounded-lg text-[10px] font-semibold border transition ${
                                  isSelected
                                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-amber-400'
                                }`}
                              >
                                {isSelected ? '✓ ' : ''}{school.name}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
              <div className="col-span-2">
                <label className="text-[10px] text-slate-400 block mb-0.5">অফিসিয়াল মন্তব্য / নোটিশ</label>
                <input
                  name="officialNote"
                  defaultValue={editingLcMember.officialNote || ''}
                  placeholder="যেকোনো অফিসিয়াল বার্তা..."
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] ${inputBg}`}
                />
              </div>

              {isHost ? (
                <div className="col-span-2">
                  <label className="text-[10px] text-amber-400 block mb-0.5">পাসওয়ার্ড (শুধু Host)</label>
                  <input
                    name="password"
                    defaultValue={editingLcMember.password}
                    placeholder="পাসওয়ার্ড সেট করুন"
                    required={!editingLcMember.password}
                    className={`w-full px-2.5 py-1.5 rounded-lg border border-amber-500/40 text-[11px] ${inputBg}`}
                  />
                </div>
              ) : (
                <div className="col-span-2 px-2.5 py-1.5 rounded-lg bg-slate-800/50 text-[10px] text-slate-400">
                  🔒 প্রাথমিক পাসওয়ার্ড: ফোনের শেষ ৪ ডিজিট (শুধু Host বদলাতে পারবেন)
                </div>
              )}
              <button
                type="submit"
                className="col-span-2 mt-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition"
              >
                {editingLcMember.status === 'pending' ? '✅ অনুমোদন (Approve) ও সেভ করুন' : '💾 তথ্য আপডেট করুন'}
              </button>
                            {isTeacherOrHost && (
                <button
                  type="button"
                  onClick={async () => {
                    const step1 = window.confirm(`সতর্কতা! আপনি কি "${editingLcMember.name}" (${editingLcMember.phone})-কে স্থায়ীভাবে ডিলিট করতে চান?`);
                    if (!step1) return;

                    const typedName = window.prompt(`স্থায়ীভাবে ডিলিট নিশ্চিত করতে নিচে সদস্যের নাম "${editingLcMember.name}" হুবহু লিখুন:`);
                    if (!typedName || typedName.trim() !== editingLcMember.name.trim()) {
                      showToast('❌ নাম মেলেনি! ডিলিট বাতিল করা হয়েছে।');
                      return;
                    }

                    await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'lc_portal_users', editingLcMember.id));
                    setEditingLcMember(null);
                    showToast('🗑️ সদস্য/আবেদন স্থায়ীভাবে ডিলিট হয়েছে!');
                  }}
                  className="col-span-2 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-400 text-xs font-bold transition"
                >
                  🗑️ সদস্য / আবেদন ডিলিট করুন (২-ধাপ নিশ্চিতকরণ)
                </button>
              )}
               </form>
            </div>
          </div>
        )}
        {activeTab === 'profile' && (
          <div className="max-w-3xl mx-auto px-3.5 pb-6 space-y-4">
                      {lcUser && lcUser.role === 'Student' && (
            <div className={`p-4 rounded-2xl border space-y-2.5 ${cardBg}`}>
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-extrabold text-emerald-400">🧾 ডিজিটাল বেতন রসিদ ও ইতিহাস</h4>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    lcUser.feeStatus === 'Paid'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {lcUser.feeStatus || 'Pending'}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-xs flex items-center justify-between">
                <div>
                  <p className="font-bold text-white">
                    মাস: <span className="text-blue-400">{lcUser.lastPaidMonth || 'চলতি মাস'}</span>
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    রোল: {lcUser.roll} • ব্যাচ: {lcUser.batch || 'General'} • উপস্থিতি: {lcUser.attendance || '0%'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedReceiptData({
                      receiptNo: `LC-${(lcUser.roll || '00').replace(/[^0-9]/g, '')}-${new Date().getFullYear()}`,
                      name: lcUser.name,
                      roll: lcUser.roll,
                      phone: lcUser.phone,
                      batch: lcUser.batch || 'General',
                      month: lcUser.lastPaidMonth || new Date().toLocaleDateString('bn-BD', { month: 'long', year: 'numeric' }),
                      status: lcUser.feeStatus || 'Pending',
                      date: new Date().toLocaleDateString('bn-BD')
                    })
                  }
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold"
                >
                  রসিদ দেখুন
                </button>
              </div>
            </div>
          )}
            {/* === App Bug রিপোর্ট বক্স (ছবি ও মেসেজসহ Host-কে জানানোর ব্যবস্থা) === */}
            <div className={`p-4 rounded-2xl border space-y-3 ${cardBg}`}>
              <h3 className="text-xs font-extrabold text-rose-400 flex items-center gap-1.5">
                🐞 App Bug / সমস্যা রিপোর্ট করুন (সরাসরি Host-কে)
              </h3>

              <form onSubmit={handleSendBugReport} className="space-y-2.5">
                <textarea
                  rows="2"
                  value={bugText}
                  onChange={(e) => setBugText(e.target.value)}
                  placeholder="অ্যাপে কোনো সমস্যা বা বাগ পেলে বিস্তারিত লিখুন..."
                  className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none focus:border-rose-400 ${inputBg}`}
                />

                <div className="flex items-center justify-between gap-2">
                  <label className="cursor-pointer px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-slate-200">
                    📷 স্ক্রিনশট / ছবি যুক্ত করুন
                    <input type="file" accept="image/*" onChange={handleBugImageSelect} className="hidden" />
                  </label>

                  <button
                    type="submit"
                    disabled={sendingBug || (!bugText.trim() && !bugImage)}
                    className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-bold transition"
                  >
                    {sendingBug ? 'পাঠানো হচ্ছে...' : 'Host-কে পাঠান'}
                  </button>
                </div>

                {bugImage && (
                  <div className="relative inline-block mt-1">
                    <img src={bugImage} alt="Bug Preview" className="h-20 rounded-lg border border-slate-700 object-cover" />
                    <button
                      type="button"
                      onClick={() => setBugImage('')}
                      className="absolute -top-1.5 -right-1.5 bg-rose-600 text-white rounded-full w-5 h-5 text-[10px] font-bold"
                    >
                      ✕
                    </button>
                  </div>
                )}
              </form>

              {isHost && bugReports.length > 0 && (
                <div className="pt-2 border-t border-slate-700/50 space-y-2">
                  <span className="text-[11px] font-bold text-amber-400 block">
                    🛡️ প্রাপ্ত Bug রিপোর্টসমূহ ({bugReports.length})
                  </span>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {bugReports.map((b) => (
                      <div key={b.id} className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-700 text-xs space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-emerald-400">
                            {b.senderName} ({b.senderRole})
                          </span>
                          <button
                            type="button"
                            onClick={() => deleteDoc(doc(db, 'app_bug_reports', b.id))}
                            className="text-[10px] text-rose-400 hover:underline font-semibold"
                          >
                            মুছুন
                          </button>
                        </div>
                        <p className="text-slate-200 whitespace-pre-wrap">{b.message}</p>
                        {b.image && (
                          <img
                            src={b.image}
                            alt="Bug Screenshot"
                              onClick={() => setFullscreenImage(b.image)}

    
                            className="max-h-32 rounded-lg border border-slate-700 cursor-pointer"
                          />
                        )}
                        <span className="text-[9px] text-slate-400 block">{b.dateStr}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* === App Builder ক্রেডিট === */}
               <div className="text-center pt-3 pb-24 space-y-0.5">
  
              <p className="text-[11px] text-slate-400 font-medium">
                Language Classroom • Smart Learning Platform
              </p>
              <p className="text-xs font-extrabold text-blue-400">
                App Builder: Tonmoy Sarker Udoy
              </p>
            </div>
          </div>
        )}
      {/* বটম নেভিগেশন বার (ভাসমান পিল-শেপ) */}
<nav className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[94%] max-w-md pointer-events-none">
  <div className="pointer-events-auto grid grid-cols-5 p-1.5 rounded-full bg-[#0e1419]/85 backdrop-blur-xl border border-white/10 shadow-[0_12px_40px_rgba(0,0,0,0.65)]">
    {[
      { id: 'tutor', label: 'AI Studio', icon: AiStudioIcon },
{ id: 'classroom', label: 'Classroom', icon: ClassroomIcon, badge: unreadNoticeCount },
{ id: 'exam', label: 'Quiz & 1v1', icon: QuizIcon },
{ id: 'flashcards', label: 'Tools', icon: ToolsIcon },
{ id: 'profile', label: 'My ID', icon: MyIdIcon },

    ].map((tab) => {
      const Icon = tab.icon;
      const isActive = activeTab === tab.id;
      return (
        <button
          key={tab.id}
          onClick={() => { setActiveTab(tab.id); if (tab.id === 'classroom') setUnreadNoticeCount(0); }}
          className={`relative flex flex-col items-center justify-center py-2 rounded-full text-[10px] font-semibold transition-all duration-300 ${
            isActive
              ? 'bg-[#27d18f]/15 text-[#27d18f] scale-[1.03]'
              : darkMode
              ? 'text-slate-400 hover:text-slate-200'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
        <Icon className={`w-6 h-6 mb-0.5 transition-transform duration-200 ${isActive ? 'scale-105' : 'opacity-90'}`} />

          {tab.badge > 0 && (
            <span className="absolute top-1 right-3 bg-rose-500 text-white text-[9px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center">
              {tab.badge}
            </span>
          )}
          <span className="tracking-tight whitespace-nowrap">{tab.label}</span>
          {isActive && (
            <span className="absolute -bottom-0.5 w-4 h-0.5 rounded-full bg-[#27d18f] shadow-[0_0_8px_#27d18f]" />
          )}
        </button>
      );
    })}
  </div>
</nav>

            {fullscreenImage && (
        <div
          onClick={() => setFullscreenImage(null)}
          className="fixed inset-0 z-[9999] bg-black/95 flex flex-col items-center justify-center p-4"
        >
          <div className="w-full max-w-lg flex justify-between items-center mb-3">
            <span className="text-xs text-slate-300 font-semibold">🖼️ ফুল-স্ক্রিন প্রিভিউ</span>
            <div className="flex gap-2">
              <a
                href={fullscreenImage}
                download="screenshot.png"
                onClick={(e) => e.stopPropagation()}
                className="px-3 py-1 rounded-lg bg-blue-600 text-white text-xs font-bold"
              >
                ডাউনলোড
              </a>
              <button
                type="button"
                onClick={() => setFullscreenImage(null)}
                className="px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold"
              >
                ✕ বন্ধ করুন
              </button>
            </div>
          </div>
          <img
            src={fullscreenImage}
            alt="Full Preview"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[80vh] rounded-xl object-contain border border-slate-700"
          />
        </div>
      )}

      {/* মডার্ন কর্পোরেট বেতনের রসিদ (Official Money Receipt) */}
{selectedReceiptData && (
  <div
    onClick={() => setSelectedReceiptData(null)}
    className="fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
  >
    <style>{`
      @media print {
        @page {
          size: landscape;
          margin: 8mm;
        }
        html, body {
          height: 100vh !important;
          max-height: 100vh !important;
          overflow: hidden !important;
          margin: 0 !important;
          padding: 0 !important;
        }
        body * {
          visibility: hidden !important;
        }
        #printable-money-receipt-pro,
        #printable-money-receipt-pro * {
          visibility: visible !important;
        }
        #printable-money-receipt-pro {
          position: absolute !important;
          left: 0 !important;
          top: 0 !important;
          width: 100% !important;
          max-width: 100% !important;
          margin: 0 !important;
          padding: 0 !important;
          box-shadow: none !important;
          border: none !important;
          page-break-after: avoid !important;
          break-after: avoid !important;
        }
        .no-print-btn {
          display: none !important;
        }
      }
    `}</style>

    <div
      id="printable-money-receipt-pro"
      onClick={(e) => e.stopPropagation()}
      className="relative w-full max-w-[680px] mx-auto bg-white text-slate-900 rounded-xl shadow-2xl overflow-hidden border border-slate-200 print:shadow-none print:border-0 print:rounded-none"
      style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}
    >
      {/* উপরের সূক্ষ্ম কর্পোরেট অ্যাক্সেন্ট বার */}
      <div className="h-1.5 w-full bg-[#0F1E3D]" />

      <div className="px-6 sm:px-9 py-6 sm:py-7">
        {/* ১. হেডার: বামে ব্র্যান্ডিং, ডানে রসিদ ইনফো */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-5 border-b border-slate-200">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-lg border border-slate-200 bg-white p-1 flex items-center justify-center shrink-0">
              <img
                src="/IMG_20261215_201328.jpg"
                alt="Language Classroom"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h2 className="text-[19px] sm:text-[21px] font-bold text-[#0F1E3D] tracking-tight leading-tight">
                Language Classroom
              </h2>
              <p className="text-[10.5px] font-medium text-slate-500 mt-0.5">
                A Platform to Learn and Practice Languages • Brahmanbaria
              </p>
            </div>
          </div>

          <div className="sm:text-right text-[11px] text-slate-500 space-y-0.5 shrink-0">
            <p className="font-bold text-[#0F1E3D] uppercase tracking-wider text-[10px]">
              Official Money Receipt
            </p>
            <p>
              রসিদ নং:{' '}
              <span className="font-bold text-slate-800">
                {selectedReceiptData.receiptNo || `${selectedReceiptData.roll || 'LC'}-${new Date().getFullYear()}`}
              </span>
            </p>
            <p>
              তারিখ:{' '}
              <span className="font-semibold text-slate-800">
                {selectedReceiptData.date || new Date().toLocaleDateString('bn-BD')}
              </span>
            </p>
          </div>
        </div>

        {/* ২. শিক্ষার্থীর তথ্য */}
        <div className="py-4 border-b border-slate-200">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.14em] mb-2">
            Student Information
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-6 text-[12.5px]">
            <div className="flex items-baseline justify-between sm:justify-start sm:gap-2">
              <span className="text-slate-500">শিক্ষার্থীর নাম:</span>
              <span className="font-bold text-slate-900">{selectedReceiptData.name}</span>
            </div>
            <div className="flex items-baseline justify-between sm:justify-start sm:gap-2">
              <span className="text-slate-500">রোল ও ব্যাচ:</span>
              <span className="font-semibold text-slate-800">
                {selectedReceiptData.roll || 'N/A'}{' '}
                {selectedReceiptData.batch ? `(${selectedReceiptData.batch})` : ''}
              </span>
            </div>
            <div className="flex items-baseline justify-between sm:justify-start sm:gap-2">
              <span className="text-slate-500">মোবাইল:</span>
              <span className="font-semibold text-slate-800">
                {selectedReceiptData.phone || 'N/A'}
              </span>
            </div>
            <div className="flex items-baseline justify-between sm:justify-start sm:gap-2">
              <span className="text-slate-500">পরিশোধিত মাস:</span>
              <span className="font-bold text-[#0F1E3D]">
                {selectedReceiptData.month || 'N/A'}
              </span>
            </div>
          </div>
        </div>

        {/* ৩. পেমেন্ট বিবরণী টেবিল */}
        <div className="py-4">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.14em] mb-2">
            Payment Details
          </p>
          <div className="overflow-hidden rounded-lg border border-slate-200">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px] uppercase tracking-wider">
                  <th className="py-2.5 px-3.5 font-bold">বিবরণ (Description)</th>
                  <th className="py-2.5 px-3 font-bold text-center">মাস</th>
                  <th className="py-2.5 px-3 font-bold text-center">স্ট্যাটাস</th>
                  <th className="py-2.5 px-3.5 font-bold text-right">পরিমাণ (BDT)</th>
                </tr>
              </thead>
              <tbody>
                <tr className="bg-white">
                  <td className="py-3.5 px-3.5 font-semibold text-slate-900">
                    মাসিক টিউশন ফি (Monthly Tuition Fee)
                  </td>
                  <td className="py-3.5 px-3 text-center font-medium text-slate-700">
                    {selectedReceiptData.month || '—'}
                  </td>
                  <td className="py-3.5 px-3 text-center">
                    <span className="inline-block px-2.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-[10px] uppercase tracking-wider">
                      Paid
                    </span>
                  </td>
                  <td className="py-3.5 px-3.5 text-right font-bold text-[#0F1E3D] text-[14px]">
                    ৳ {selectedReceiptData.amount ?? selectedReceiptData.status ?? '0'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* ৪. ফুটার ও সিগনেচার */}
        <div className="flex items-end justify-between mt-6 pt-4 border-t border-slate-200">
          <div className="text-[10px] text-slate-500 leading-relaxed">
            <p className="font-semibold text-slate-700">ডিজিটালভাবে জেনারেটেড রসিদ</p>
            <p>Powered by Language Classroom</p>
          </div>

          <div className="text-center min-w-[155px]">
            <p
              className="text-[22px] leading-none text-[#0F1E3D] pb-1"
              style={{ fontFamily: "'Great Vibes', 'Brush Script MT', cursive, serif" }}
            >
              {selectedReceiptData.receivedBy || 'Sarowar'}
            </p>
            <div className="w-full h-[1px] bg-slate-400" />
            <p className="text-[9.5px] font-bold text-slate-700 mt-1">
              Authorized Signature
            </p>
          </div>
        </div>

        {/* ৫. প্রিন্ট ও বন্ধ করার বাটন (প্রিন্টের সময় লুকানো থাকবে) */}
        <div className="no-print-btn flex gap-2 mt-5 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex-1 bg-[#0F1E3D] hover:bg-[#1A2D54] text-white py-2.5 rounded-lg text-xs font-semibold transition"
          >
            প্রিন্ট / PDF
          </button>
          <button
            type="button"
            onClick={() => setSelectedReceiptData(null)}
            className="px-4 bg-slate-200 hover:bg-slate-300 text-slate-800 py-2.5 rounded-lg text-xs font-semibold transition"
          >
            বন্ধ করুন
          </button>
        </div>
      </div>
    </div>
  </div>
)}
    
{/* রেজাল্ট এন্ট্রি (শিক্ষক) ও আমার মার্কশিট (স্টুডেন্ট) */}
{showResultModal && (
  <div
    onClick={() => setShowResultModal(false)}
    className="fixed inset-0 z-[9998] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3"
  >
    <div
      onClick={(e) => e.stopPropagation()}
      className="w-full max-w-2xl max-h-[90vh] bg-white text-slate-900 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
    >
      <div className="bg-gradient-to-r from-[#1D2088] via-blue-700 to-[#D32F2F] text-white px-5 py-3.5 flex items-center justify-between">
        <div>
          <h3 className="text-base font-extrabold">
            {isTeacherOrHost ? 'রেজাল্ট এন্ট্রি ও পাবলিশ প্যানেল' : 'আমার রেজাল্ট ও মার্কশিট'}
          </h3>
          <p className="text-[11px] text-blue-100">
            {isTeacherOrHost
              ? 'নম্বর দিয়ে পাবলিশ করলে স্টুডেন্টরা অ্যাপেই দেখতে ও ডাউনলোড করতে পারবে'
              : 'আপনার প্রকাশিত সকল পরীক্ষার মার্কশিট এখান থেকে ডাউনলোড করুন'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowResultModal(false)}
          className="px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-xs font-bold"
        >
          ✕
        </button>
      </div>

      {isTeacherOrHost ? (
        <>
          <div className="grid grid-cols-3 gap-2.5 p-4 bg-slate-50 border-b border-slate-200">
            <div className="col-span-2">
              <label className="text-[10px] font-bold text-slate-500 block mb-1">পরীক্ষার নাম</label>
              <input
                type="text"
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder="যেমন: স্পোকেন অ্যাসেসমেন্ট / মডেল টেস্ট - ০১"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 block mb-1">মোট নম্বর</label>
              <input
                type="number"
                value={examFullMarks}
                onChange={(e) => setExamFullMarks(Number(e.target.value) || 0)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {(() => {
              const rankedList = (lcAllMembers || [])
                .filter((m) => m.role === 'Student' || !m.role)
                .map((st) => {
                  const sid = st.id || st.roll || st.name;
                  const rawVal = examMarks[sid];
                  const obtained = rawVal === '' || rawVal === undefined ? null : Number(rawVal);
                  const customResult = examGrades[sid] || '';
                  const remark = examRemarks[sid] || '';
                  return { ...st, sid, obtained, customResult, remark };
                })
                .sort((a, b) => (b.obtained ?? -1) - (a.obtained ?? -1));

              return rankedList.map((st, idx) => {
                const hasMark = st.obtained !== null && !isNaN(st.obtained);
                const hasAnyData = hasMark || st.customResult.trim() !== '' || st.remark.trim() !== '';
                const rank = hasMark ? idx + 1 : '-';

                return (
                  <div
                    key={st.sid}
                    className="p-3 rounded-xl border border-slate-200 bg-white shadow-sm space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-[10px] font-extrabold text-[#1D2088]">
                            #{rank}
                          </span>
                          <p className="text-xs font-bold text-slate-900 truncate">{st.name}</p>
                        </div>
                        <p className="text-[10px] text-slate-500">
                          রোল: {st.roll || 'N/A'} {st.batch ? `• ${st.batch}` : ''}
                        </p>
                      </div>

                      <input
                        type="number"
                        min="0"
                        max={examFullMarks}
                        placeholder="নম্বর"
                        value={examMarks[st.sid] ?? ''}
                        onChange={(e) =>
                          setExamMarks((prev) => ({ ...prev, [st.sid]: e.target.value }))
                        }
                        className="w-14 px-2 py-1.5 text-center rounded-lg border border-slate-300 text-xs font-extrabold focus:border-blue-600 outline-none"
                      />

                      <button
                        type="button"
                        disabled={!hasAnyData || publishingResult}
                        onClick={() => handlePublishStudentResult(st, rank)}
                        className={`px-2.5 py-1.5 rounded-lg text-[10.5px] font-bold transition shrink-0 ${
                          hasAnyData
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        পাবলিশ
                      </button>

                      <button
                        type="button"
                        disabled={!hasAnyData}
                        onClick={() =>
                          setSelectedMarksheet({
                            ...st,
                            examTitle,
                            fullMarks: examFullMarks,
                            obtained: st.obtained,
                            rank,
                            customResult: st.customResult,
                            remark: st.remark,
                            date: new Date().toLocaleDateString('bn-BD')
                          })
                        }
                        className={`px-2.5 py-1.5 rounded-lg text-[10.5px] font-bold transition shrink-0 ${
                          hasAnyData
                            ? 'bg-[#1D2088] hover:bg-blue-800 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        মার্কশিট
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      <input
                        type="text"
                        placeholder="বিস্তারিত ফলাফল / গ্রেড (যেমন: Level B2 / Excellent)"
                        value={st.customResult}
                        onChange={(e) =>
                          setExamGrades((prev) => ({ ...prev, [st.sid]: e.target.value }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50/40 text-[11px] font-semibold text-slate-800 outline-none focus:border-[#1D2088]"
                      />
                      <input
                        type="text"
                        placeholder="মন্তব্য / পরামর্শ (ঐচ্ছিক)"
                        value={st.remark}
                        onChange={(e) =>
                          setExamRemarks((prev) => ({ ...prev, [st.sid]: e.target.value }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-700 outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        </>
      ) : (
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {(() => {
            const myPhone = (lcUser?.phone || userProfile?.phone || '').replace(/\D/g, '');
            const myId = lcUser?.id || user?.uid || '';
            const myName = (lcUser?.name || userProfile?.displayName || '').trim().toLowerCase();

            const myResults = publishedResults.filter((r) => {
              const rPhone = (r.phone || '').replace(/\D/g, '');
              if (myId && r.studentId === myId) return true;
              if (myPhone && rPhone && rPhone === myPhone) return true;
              if (myName && (r.studentName || '').trim().toLowerCase() === myName) return true;
              return false;
            });

            if (myResults.length === 0) {
              return (
                <div className="text-center py-12 text-slate-500 text-xs font-semibold">
                  এখনো আপনার কোনো পরীক্ষার মার্কশিট প্রকাশিত হয়নি।
                </div>
              );
            }

            return myResults.map((res) => (
              <div
                key={res.id}
                className="p-3.5 rounded-xl border border-indigo-200/80 bg-indigo-50/40 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-[#1D2088] truncate">{res.examTitle}</p>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    নম্বর: <b>{res.obtained ?? '-'}/{res.fullMarks}</b> • মেধাক্রম: <b>#{res.rank}</b>
                  </p>
                  {res.customResult && (
                    <p className="text-[11px] font-bold text-emerald-700 mt-0.5">{res.customResult}</p>
                  )}
                  <p className="text-[10px] text-slate-400 mt-0.5">তারিখ: {res.date}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedMarksheet({
                      name: res.studentName,
                      roll: res.roll,
                      batch: res.batch,
                      phone: res.phone,
                      examTitle: res.examTitle,
                      fullMarks: res.fullMarks,
                      obtained: res.obtained,
                      rank: res.rank,
                      customResult: res.customResult,
                      remark: res.remark,
                      date: res.date
                    })
                  }
                  className="px-3.5 py-2 rounded-xl bg-[#1D2088] hover:bg-blue-800 text-white text-xs font-bold shadow-sm shrink-0"
                >
                  দেখুন / PDF
                </button>
              </div>
            ));
          })()}
        </div>
      )}
    </div>
  </div>
)}

{/* আন্তর্জাতিক মানের মিনিমালিস্ট ল্যান্ডস্কেপ সার্টিফিকেট ও মার্কশিট */}
{selectedMarksheet && (
    <div
    onClick={() => setSelectedMarksheet(null)}
    className="fixed inset-0 z-[9999] bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-2 sm:p-4 overflow-y-auto"
  >
        <style>{`
      @media print {
        @page {
          size: landscape;
          margin: 6mm;
        }
        html, body {
          height: 100vh !important;
          max-height: 100vh !important;
          overflow: hidden !important;
          margin: 0 !important;
          padding: 0 !important;
        }
        body * {
          visibility: hidden !important;
        }
        #printable-certificate,
        #printable-certificate * {
          visibility: visible !important;
        }
        #printable-certificate {
          position: absolute !important;
          left: 0 !important;
          top: 0 !important;
          width: 100% !important;
          max-width: 100% !important;
          margin: 0 !important;
          padding: 0 !important;
          box-shadow: none !important;
          page-break-after: avoid !important;
          break-after: avoid !important;
        }
        .no-print-btn {
          display: none !important;
        }
      }
    `}</style>

    <div
      id="printable-certificate"
      onClick={(e) => e.stopPropagation()}
      className="relative w-full max-w-[820px] bg-[#FCFBF7] text-[#111827] shadow-2xl print:shadow-none print:max-w-full print:w-full print:m-0"
      style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}
    >
      {/* ক্লাসিক আউটার ও ইনার ফ্রেম */}
      <div className="p-4 sm:p-6">
        <div className="border-[2px] border-[#0F1E3D] p-1.5">
          <div className="relative border border-[#B8973E]/70 px-6 sm:px-12 py-7 sm:py-10 overflow-hidden bg-[#FCFBF7]">
            {/* চার কোনায় সূক্ষ্ম কর্নার মার্কার */}
            <div className="pointer-events-none absolute top-0 left-0 w-5 h-5 border-t-[3px] border-l-[3px] border-[#0F1E3D]" />
            <div className="pointer-events-none absolute top-0 right-0 w-5 h-5 border-t-[3px] border-r-[3px] border-[#0F1E3D]" />
            <div className="pointer-events-none absolute bottom-0 left-0 w-5 h-5 border-b-[3px] border-l-[3px] border-[#0F1E3D]" />
            <div className="pointer-events-none absolute bottom-0 right-0 w-5 h-5 border-b-[3px] border-r-[3px] border-[#0F1E3D]" />

            {/* ১. হেডার: লোগো ও প্রতিষ্ঠানের নাম */}
            <div className="flex flex-col items-center text-center">
              <div className="w-14 h-14 rounded-full border border-[#B8973E]/60 bg-white p-1 flex items-center justify-center mb-3">
                <img
                  src="/IMG_20261215_201328.jpg"
                  alt="Language Classroom"
                  className="w-full h-full object-contain rounded-full"
                />
              </div>
              <h2
                className="text-[20px] sm:text-[24px] font-bold tracking-[0.14em] text-[#0F1E3D] uppercase"
                style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
              >
                Language Classroom
              </h2>
              <p className="text-[9.5px] sm:text-[10px] font-semibold tracking-[0.22em] text-[#6B7280] uppercase mt-1">
                A Platform to Learn and Practice Languages • Brahmanbaria
              </p>
            </div>

            {/* সূক্ষ্ম ডিভাইডার ও সার্টিফিকেট টাইটেল */}
            <div className="my-5 sm:my-6 flex items-center justify-center gap-4">
              <div className="h-[1px] flex-1 bg-[#B8973E]/50" />
              <span
                className="text-[11px] sm:text-[12px] font-bold tracking-[0.28em] text-[#8C6D1F] uppercase"
                style={{ fontFamily: "'Georgia', serif" }}
              >
                Certificate of Achievement
              </span>
              <div className="h-[1px] flex-1 bg-[#B8973E]/50" />
            </div>

            {/* ২. মূল প্রশংসাপত্র অংশ */}
            <div className="text-center">
              <p className="text-[11px] font-medium text-[#6B7280] italic tracking-wide">
                This is to certify that
              </p>

              <h3
                className="mt-2 pb-1.5 inline-block px-8 border-b border-[#0F1E3D]/35 text-[28px] sm:text-[36px] font-normal text-[#0F1E3D] leading-tight"
                style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
              >
                {selectedMarksheet.name}
              </h3>

              <p className="text-[11px] text-[#4B5563] mt-2.5 tracking-wide">
                Roll No: <span className="font-bold text-[#111827]">{selectedMarksheet.roll || 'N/A'}</span>
                {selectedMarksheet.batch ? (
                  <>
                    <span className="mx-2 text-[#B8973E]">•</span>
                    Batch: <span className="font-bold text-[#111827]">{selectedMarksheet.batch}</span>
                  </>
                ) : null}
              </p>

              <p className="mt-3.5 text-[12px] sm:text-[13px] text-[#374151] max-w-xl mx-auto leading-relaxed">
                has successfully completed the assessment{' '}
                <span className="font-bold text-[#0F1E3D]">{selectedMarksheet.examTitle}</span>
                {selectedMarksheet.customResult ? (
                  <>
                    {' '}with the evaluation of{' '}
                    <span className="font-bold text-[#0F1E3D]">{selectedMarksheet.customResult}</span>
                  </>
                ) : null}
                .
              </p>
            </div>

            {/* ৩. সংক্ষিপ্ত ও পরিচ্ছন্ন স্কোর স্ট্রিপ */}
            {(() => {
              const full = Number(selectedMarksheet.fullMarks) || 0;
              const obt =
                selectedMarksheet.obtained !== null &&
                selectedMarksheet.obtained !== undefined &&
                !isNaN(Number(selectedMarksheet.obtained))
                  ? Number(selectedMarksheet.obtained)
                  : null;
              const pct = full > 0 && obt !== null ? Math.round((obt / full) * 100) : null;

              return (
                <div className="mt-6 max-w-lg mx-auto border-y border-[#E5E7EB] py-3 grid grid-cols-4 divide-x divide-[#E5E7EB] text-center">
                  <div className="px-2">
                    <span className="block text-[9px] font-semibold uppercase tracking-[0.14em] text-[#6B7280]">
                      Full Marks
                    </span>
                    <span className="block text-[15px] sm:text-[16px] font-bold text-[#111827] mt-0.5">
                      {selectedMarksheet.fullMarks}
                    </span>
                  </div>
                  <div className="px-2">
                    <span className="block text-[9px] font-semibold uppercase tracking-[0.14em] text-[#6B7280]">
                      Obtained
                    </span>
                    <span className="block text-[15px] sm:text-[16px] font-bold text-[#0F1E3D] mt-0.5">
                      {obt !== null ? obt : '—'}
                    </span>
                  </div>
                  <div className="px-2">
                    <span className="block text-[9px] font-semibold uppercase tracking-[0.14em] text-[#6B7280]">
                      Percentage
                    </span>
                    <span className="block text-[15px] sm:text-[16px] font-bold text-[#111827] mt-0.5">
                      {pct !== null ? `${pct}%` : '—'}
                    </span>
                  </div>
                  <div className="px-2">
                    <span className="block text-[9px] font-semibold uppercase tracking-[0.14em] text-[#6B7280]">
                      Position
                    </span>
                    <span className="block text-[15px] sm:text-[16px] font-bold text-[#8C6D1F] mt-0.5">
                      #{selectedMarksheet.rank}
                    </span>
                  </div>
                </div>
              );
            })()}

            {selectedMarksheet.remark && (
              <p className="mt-3 text-center text-[11px] italic text-[#4B5563]">
                &ldquo;{selectedMarksheet.remark}&rdquo;
              </p>
            )}

            {/* ৪. ফুটার: তারিখ/আইডি এবং অথরাইজড সিগনেচার */}
            <div className="mt-8 sm:mt-10 flex items-end justify-between gap-4">
              <div className="text-left min-w-[140px]">
                <p className="text-[11px] font-semibold text-[#111827]">
                  {selectedMarksheet.date}
                </p>
                <div className="w-32 h-[1px] bg-[#0F1E3D]/40 my-1.5" />
                <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#6B7280]">
                  Date of Issue
                </p>
                <p className="text-[8.5px] text-[#9CA3AF] mt-1 tracking-wider uppercase">
                  Ref: LC-{new Date().getFullYear()}-{String(selectedMarksheet.roll || '01').replace(/\s+/g, '')}
                </p>
              </div>

              {/* সূক্ষ্ম মনোগ্রাম সিল */}
              <div className="hidden sm:flex w-14 h-14 rounded-full border border-[#B8973E]/70 items-center justify-center">
                <div className="w-11 h-11 rounded-full border border-dashed border-[#0F1E3D]/40 flex items-center justify-center">
                  <span
                    className="text-[10px] font-bold text-[#0F1E3D] tracking-widest"
                    style={{ fontFamily: "'Georgia', serif" }}
                  >
                    LC
                  </span>
                </div>
              </div>

              <div className="text-center min-w-[175px]">
                <p
                  className="text-[24px] sm:text-[26px] leading-none text-[#0F1E3D] pb-1"
                  style={{ fontFamily: "'Great Vibes', 'Brush Script MT', cursive, serif" }}
                >
                  Supanul Islam Supan
                </p>
                <div className="w-full h-[1px] bg-[#0F1E3D]/50 my-1" />
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#111827]">
                  Founder &amp; Chairman
                </p>
                <p className="text-[9px] text-[#6B7280] mt-0.5">Language Classroom</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* অ্যাকশন বাটন (সার্টিফিকেটের বাইরে ও প্রিন্টের সময় লুকানো থাকবে) */}
      <div className="no-print-btn flex gap-2 px-4 sm:px-6 pb-4 sm:pb-6 bg-[#FCFBF7]">
        <button
          type="button"
          onClick={() => window.print()}
          className="flex-1 bg-[#0F1E3D] hover:bg-[#1A2D54] text-white py-2.5 rounded-lg text-xs font-semibold tracking-wide transition"
        >
          প্রিন্ট / PDF ডাউনলোড
        </button>
        <a
          href={`https://wa.me/88${(selectedMarksheet.phone || '').replace(/\D/g, '')}?text=${encodeURIComponent(
            `Language Classroom - Certificate of Achievement\nAssessment: ${selectedMarksheet.examTitle}\nCandidate: ${selectedMarksheet.name}\nScore: ${selectedMarksheet.obtained ?? '-'}/${selectedMarksheet.fullMarks}\nPosition: #${selectedMarksheet.rank}${
              selectedMarksheet.customResult ? `\nEvaluation: ${selectedMarksheet.customResult}` : ''
            }${selectedMarksheet.remark ? `\nRemark: ${selectedMarksheet.remark}` : ''}`
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 bg-emerald-700 hover:bg-emerald-800 text-white py-2.5 rounded-lg text-xs font-semibold flex items-center transition"
        >
          WhatsApp
        </a>
        <button
          type="button"
          onClick={() => setSelectedMarksheet(null)}
          className="px-4 bg-slate-200 hover:bg-slate-300 text-slate-800 py-2.5 rounded-lg text-xs font-semibold transition"
        >
          বন্ধ
        </button>
      </div>
    </div>
  </div>
)}

      {groupToDelete && (
  <div
    onClick={() => {
      if (!isDeletingGroup) {
        setGroupToDelete(null);
        setDeleteGroupConfirmCode('');
      }
    }}
    className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
  >
    <div
      onClick={(e) => e.stopPropagation()}
      className="w-full max-w-sm bg-slate-900 border-2 border-rose-500/60 text-white rounded-2xl p-5 shadow-2xl space-y-3"
    >
      <div className="text-center space-y-1">
        <span className="inline-block px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-400 text-[10px] font-extrabold uppercase tracking-wider">
          ২-ধাপ নিরাপত্তা যাচাই (2-Step Verification)
        </span>
        <h3 className="text-base font-extrabold text-white pt-1">গ্রুপ ডিলিট নিশ্চিত করুন</h3>
        <p className="text-xs text-slate-300">
          আপনি কি স্থায়ীভাবে <b className="text-amber-300">{groupToDelete.name}</b> গ্রুপটি ডিলিট করতে চান?
        </p>
      </div>

      <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 text-center space-y-1.5">
        <p className="text-[11px] text-slate-400">
          নিশ্চিত করতে নিচে গ্রুপের কোড{' '}
          <b className="text-rose-400 select-all tracking-wider">
            {groupToDelete.inviteCode || groupToDelete.code}
          </b>{' '}
          হুবহু টাইপ করুন:
        </p>
        <input
          type="text"
          value={deleteGroupConfirmCode}
          onChange={(e) => setDeleteGroupConfirmCode(e.target.value)}
          placeholder="এখানে গ্রুপ কোড লিখুন..."
          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-600 focus:border-rose-500 focus:outline-none text-center text-sm font-bold tracking-widest text-white uppercase"
        />
      </div>

      <div className="flex gap-2 pt-1">
        <button
          type="button"
          disabled={isDeletingGroup}
          onClick={() => {
            setGroupToDelete(null);
            setDeleteGroupConfirmCode('');
          }}
          className="flex-1 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold transition"
        >
          বাতিল করুন
        </button>
        <button
          type="button"
          disabled={
            isDeletingGroup ||
            ((groupToDelete.inviteCode || groupToDelete.code) &&
              deleteGroupConfirmCode.trim().toUpperCase() !==
                (groupToDelete.inviteCode || groupToDelete.code).trim().toUpperCase())
          }
          onClick={handleConfirmDeleteGroup}
          className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-extrabold transition"
        >
          {isDeletingGroup ? 'ডিলিট হচ্ছে...' : 'স্থায়ীভাবে ডিলিট করুন'}
        </button>
      </div>
    </div>
  </div>
)}
                  <UserProfileModal
        db={db}
        appId={appId}
        profileUser={selectedProfile}
        currentUser={lcUser || user}
        groupMsgs={groupMsgs}
        onClose={() => setSelectedProfile(null)}
      />


    </div>
  );
}
