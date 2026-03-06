/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Sprout, BookOpen, Wheat, Sparkles, Download, FileEdit, 
  CheckCircle2, AlertCircle, Loader2, PlusCircle, Pointer, 
  MessageCircleQuestion, Presentation, Upload, FileText, 
  FileCode, FileDown, Layout, ArrowLeft, ArrowRight,
  Save, FolderOpen, Trash2, X, User, Lock, LogOut, Settings, KeyRound
} from 'lucide-react';
import { GoogleGenAI, Type } from "@google/genai";

// Initialize Gemini AI
const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

const PHASES = {
  harish: {
    id: 'harish',
    title: 'חריש',
    subtitle: 'הכנת הקרקע - טרום השיעור',
    duration: '10 דקות',
    goal: 'יצירת עניין מקדים וגירוי הסקרנות לקראת הנושא החדש.',
    color: 'harish-blue',
    theme: {
      border: 'border-lilac-200 hover:border-harish-blue',
      bgHeader: 'bg-harish-blue',
      bgLight: 'bg-white/50',
      text: 'text-white',
      ring: 'focus-within:ring-harish-blue/20'
    },
    ideas: [
      'שאלת טריוויה או חידה ב-Kahoot',
      'ניסוי ביתי קטן או צילום תופעה',
      'סקר דילמות קצר',
      'שיתוף ציטוט של דמות משמעותית'
    ],
    toolsPlaceholder: 'לדוגמה: Kahoot, Google Forms, WhatsApp',
    icon: Sprout
  },
  zria: {
    id: 'zria',
    title: 'זריעה',
    subtitle: 'הקנייה פעילה ועבודה - לב השיעור',
    duration: '30-40 דקות',
    goal: 'הקנייה קצרה ע"י המורה ולאחריה עבודה אקטיבית של התלמידים (עצמאית או בקבוצות).',
    color: 'sage-green',
    theme: {
      border: 'border-lilac-200 hover:border-sage-green',
      bgHeader: 'bg-sage-green',
      bgLight: 'bg-white/50',
      text: 'text-white',
      ring: 'focus-within:ring-sage-green/20'
    },
    ideas: [
      'הקנייה בעזרת מצגת או סרטון קצר',
      'עבודה פעילה בחדרים נפרדים (Breakout rooms)',
      'עבודה עצמית או בזוגות על משימה ממוקדת',
      'בדיקת קשב ומתן תפקידים לתלמידים'
    ],
    toolsPlaceholder: 'לדוגמה: Mentimeter, Zoom Rooms, Nearpod',
    icon: BookOpen
  },
  katzir: {
    id: 'katzir',
    title: 'קציר',
    subtitle: 'הצגת תוצרים וסיכום - סוף השיעור',
    duration: '10 דקות',
    goal: 'הצגת תוצרי עבודת התלמידים במליאה, רפלקציה וסיכום של השיעור על ידי התלמידים.',
    color: 'lilac-300',
    theme: {
      border: 'border-lilac-200 hover:border-lilac-300',
      bgHeader: 'bg-lilac-300',
      bgLight: 'bg-white/50',
      text: 'text-white',
      ring: 'focus-within:ring-lilac-300/20'
    },
    ideas: [
      'הצגת תוצרים במליאה מנציגי הקבוצות',
      'לוח Padlet לרפלקציה וסיכום',
      'מתודת Think-Pair-Square-Share',
      'מתן מטלת "חריש" לשיעור הבא'
    ],
    toolsPlaceholder: 'לדוגמה: Padlet, Google Slides, Linoit',
    icon: Wheat
  }
};

const SUBJECTS = [
  'מתמטיקה', 'אנגלית', 'שפה ועברית', 'מדעים', 'היסטוריה',
  'גיאוגרפיה', 'אזרחות', 'תנ״ך', 'ספרות', 'פיזיקה',
  'כימיה', 'ביולוגיה', 'מחשבים וסייבר', 'חינוך גופני',
  'אמנות', 'מוזיקה', 'חינוך/כישורי חיים', 'אחר'
];

const GRADES = [
  'כיתה א׳', 'כיתה ב׳', 'כיתה ג׳', 'כיתה ד׳', 'כיתה ה׳', 'כיתה ו׳',
  'כיתה ז׳', 'כיתה ח׳', 'כיתה ט׳', 'כיתה י׳', 'כיתה י״א', 'כיתה י״ב'
];

interface SavedPlan {
  id: string;
  date: string;
  lessonDetails: any;
  planData: any;
}

interface UserProfile {
  name: string;
  password?: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState('harish');
  const [currentStep, setCurrentStep] = useState<'setup' | 'editor'>('setup');
  const [isLoading, setIsLoading] = useState<string | boolean>(false);
  const [isDetailLoading, setIsDetailLoading] = useState<string | boolean>(false);
  const [isSlideLoading, setIsSlideLoading] = useState(false);
  const [isConceptsLoading, setIsConceptsLoading] = useState(false);
  const [isFileLoading, setIsFileLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLibsReady, setIsLibsReady] = useState(false);
  const [savedPlans, setSavedPlans] = useState<SavedPlan[]>([]);
  const [isSavedPlansModalOpen, setIsSavedPlansModalOpen] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [authInput, setAuthInput] = useState({ name: '', password: '' });
  const [loginPassword, setLoginPassword] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState('');

  const [lessonDetails, setLessonDetails] = useState({
    subject: '',
    topic: '',
    ageGroup: '',
    duration: '60 דקות',
    additionalContext: '',
    slideTopics: ''
  });

  const [planData, setPlanData] = useState({
    harish: { activity: '', tools: '', suggestions: [] as any[], details: '' },
    zria: { activity: '', tools: '', suggestions: [] as any[], details: '' },
    katzir: { activity: '', tools: '', suggestions: [] as any[], details: '' }
  });

  useEffect(() => {
    const saved = localStorage.getItem('hazak_saved_plans');
    if (saved) {
      try {
        setSavedPlans(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse saved plans');
      }
    }

    const loadScript = (id: string, src: string) => new Promise((resolve) => {
      if (document.getElementById(id)) return resolve(true);
      const script = document.createElement('script');
      script.id = id;
      script.src = src;
      script.onload = () => resolve(true);
      document.body.appendChild(script);
    });

    Promise.all([
      loadScript('jszip-script', 'https://cdn.jsdelivr.net/gh/gitbrent/pptxgenjs@3.12.0/libs/jszip.min.js'),
      loadScript('pdfjs-script', 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.min.js'),
      loadScript('mammoth-script', 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js')
    ]).then(() => {
      if ((window as any).pdfjsLib) {
        (window as any).pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';
      }
      loadScript('pptxgenjs-script', 'https://cdn.jsdelivr.net/gh/gitbrent/pptxgenjs@3.12.0/dist/pptxgen.min.js').then(() => {
        setIsLibsReady(true);
      });
    });
  }, []);

  const handleDetailsChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setLessonDetails(prev => ({ ...prev, [name]: value }));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsFileLoading(true);
    setErrorMsg('');

    try {
      let extractedText = '';
      const ext = file.name.split('.').pop()?.toLowerCase();

      if (['txt', 'csv', 'md'].includes(ext || '')) {
        extractedText = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = (event) => resolve(event.target?.result as string);
          reader.readAsText(file);
        });
      } 
      else if (['docx'].includes(ext || '')) {
        if (!(window as any).mammoth) throw new Error("ספריית קריאת קבצי Word עדיין נטענת ברקע, נסה שוב בעוד מספר שניות.");
        const arrayBuffer = await file.arrayBuffer();
        const result = await (window as any).mammoth.extractRawText({ arrayBuffer });
        extractedText = result.value;
      } 
      else if (['pdf'].includes(ext || '')) {
        if (!(window as any).pdfjsLib) throw new Error("ספריית קריאת קבצי PDF עדיין נטענת ברקע, נסה שוב בעוד מספר שניות.");
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await (window as any).pdfjsLib.getDocument(new Uint8Array(arrayBuffer)).promise;
        let fullText = '';
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          fullText += textContent.items.map((item: any) => item.str).join(' ') + '\n';
        }
        extractedText = fullText;
      } 
      else if (['pptx'].includes(ext || '')) {
        if (!(window as any).JSZip) throw new Error("ספריית קריאת המצגות עדיין נטענת ברקע, נסה שוב בעוד מספר שניות.");
        const arrayBuffer = await file.arrayBuffer();
        const zip = await (window as any).JSZip.loadAsync(arrayBuffer);
        let fullText = '';
        const slideRegex = /ppt\/slides\/slide\d+\.xml/;
        for (const relativePath in zip.files) {
          if (slideRegex.test(relativePath)) {
            const xmlContent = await zip.files[relativePath].async('text');
            const matches = xmlContent.match(/<a:t>([\s\S]*?)<\/a:t>/g);
            if (matches) {
                fullText += matches.map(m => m.replace(/<\/?a:t>/g, '')).join(' ') + '\n';
            }
          }
        }
        extractedText = fullText;
      } 
      else {
        throw new Error('פורמט קובץ לא נתמך. אנא העלו PDF, Word (docx), PPTX, או TXT.');
      }

      if (!extractedText.trim()) {
        throw new Error('לא נמצא טקסט קריא בקובץ זה.');
      }

      setLessonDetails(prev => ({
        ...prev,
        additionalContext: prev.additionalContext ? prev.additionalContext + '\n\n--- תוכן מהקובץ (' + file.name + ') ---\n' + extractedText : '--- תוכן מהקובץ (' + file.name + ') ---\n' + extractedText
      }));

    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "שגיאה בקריאת הקובץ. אנא ודא שהקובץ תקין.");
      setTimeout(() => setErrorMsg(''), 5000);
    } finally {
      setIsFileLoading(false);
      e.target.value = '';
    }
  };

  const handlePlanChange = (phaseId: string, field: string, value: any) => {
    setPlanData(prev => ({
      ...prev,
      [phaseId]: { ...(prev as any)[phaseId], [field]: value }
    }));
  };

  const resetPlan = () => {
    setLessonDetails({ subject: '', topic: '', ageGroup: '', duration: '60 דקות', additionalContext: '', slideTopics: '' });
    setPlanData({
      harish: { activity: '', tools: '', suggestions: [], details: '' },
      zria: { activity: '', tools: '', suggestions: [], details: '' },
      katzir: { activity: '', tools: '', suggestions: [], details: '' }
    });
    setActiveTab('harish');
    setCurrentStep('setup');
    setErrorMsg('');
  };

  const saveCurrentPlan = () => {
    if (!lessonDetails.subject || !lessonDetails.topic) {
      setErrorMsg('יש למלא מקצוע ונושא כדי לשמור את המערך');
      setTimeout(() => setErrorMsg(''), 3000);
      return;
    }
    
    const newPlan: SavedPlan = {
      id: Date.now().toString(),
      date: new Date().toLocaleDateString('he-IL', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
      lessonDetails,
      planData
    };
    
    const updatedPlans = [newPlan, ...savedPlans];
    setSavedPlans(updatedPlans);
    localStorage.setItem('hazak_saved_plans', JSON.stringify(updatedPlans));
    
    alert('המערך נשמר בהצלחה!');
  };

  const loadPlan = (plan: SavedPlan) => {
    setLessonDetails(plan.lessonDetails);
    setPlanData(plan.planData);
    setCurrentStep('editor');
    setIsSavedPlansModalOpen(false);
  };

  const deletePlan = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('האם אתה בטוח שברצונך למחוק מערך זה?')) {
      const updatedPlans = savedPlans.filter(p => p.id !== id);
      setSavedPlans(updatedPlans);
      localStorage.setItem('hazak_saved_plans', JSON.stringify(updatedPlans));
    }
  };

  // -------------- AI GENERATION FUNCTIONS -------------- //

  const getErrorMessage = (error: any) => {
    try {
      const errorStr = error?.message || String(error);
      if (errorStr.includes('503') || errorStr.includes('UNAVAILABLE') || errorStr.includes('high demand')) {
        return "המודל חווה עומס כרגע. אנא נסה שוב בעוד מספר דקות.";
      }
      return error?.message || "שגיאה בתקשורת עם שרת ה-AI. נסה שוב בעוד רגע.";
    } catch (e) {
      return "שגיאה בתקשורת עם שרת ה-AI. נסה שוב בעוד רגע.";
    }
  };

  const generateFullPlanAI = async () => {
    if (!lessonDetails.topic || !lessonDetails.subject || !lessonDetails.ageGroup) {
      setErrorMsg("אנא מלא מקצוע, נושא ושכבת גיל כדי לייצר מערך.");
      setTimeout(() => setErrorMsg(''), 4000);
      return;
    }

    setIsLoading('all');
    setErrorMsg('');
    
    const contextAddition = lessonDetails.additionalContext 
      ? `\nהתבסס באופן ישיר על חומרי העזר הבאים שהוזנו על ידי המורה:\n"""\n${lessonDetails.additionalContext}\n"""\n` 
      : '';

    const promptText = `אתה מומחה פדגוגי. בנה מערך שיעור סינכרוני מלא לפי מודל חז"ק.
      מקצוע: ${lessonDetails.subject} | נושא השיעור: ${lessonDetails.topic} | כיתה: ${lessonDetails.ageGroup} | משך: ${lessonDetails.duration}
      ${contextAddition}
      הגדרת השלבים: חריש: הכנת הקרקע טרום השיעור. זריעה: הקנייה על ידי המורה, ולאחריה עבודה אקטיבית. קציר: הצגת תוצרים וסיכום.
      חובה: עבור כל שלב, הצע בדיוק 3 אפשרויות שונות. כל פעילות צריכה להיות קצרה וממוקדת (2-3 משפטים) ולכלול הצעה לכלים טכנולוגיים קונקרטיים.
      שלב רעיונות יצירתיים הכוללים שימוש בכלי AI (כמו יצירת תמונות, הלחנת שירים, או יצירת תוכן לרשתות חברתיות כמו אינסטגרם) כחלק מההצעות.
      החזר בפורמט JSON בלבד. כתוב בטקסט פשוט בלבד ללא תגיות HTML בשום צורה.`;

    try {
      if (!process.env.GEMINI_API_KEY) {
        throw new Error("מפתח API חסר. אנא ודא שהגדרת את GEMINI_API_KEY.");
      }

      const response = await genAI.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: promptText,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              harish: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { activity: { type: Type.STRING }, tools: { type: Type.STRING } } } },
              zria: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { activity: { type: Type.STRING }, tools: { type: Type.STRING } } } },
              katzir: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { activity: { type: Type.STRING }, tools: { type: Type.STRING } } } }
            },
            required: ["harish", "zria", "katzir"]
          }
        }
      });

      const jsonText = response.text;
      if (jsonText) {
        const generatedData = JSON.parse(jsonText);
        setPlanData({
          harish: { activity: generatedData.harish?.[0]?.activity || '', tools: generatedData.harish?.[0]?.tools || '', suggestions: generatedData.harish || [], details: '' },
          zria: { activity: generatedData.zria?.[0]?.activity || '', tools: generatedData.zria?.[0]?.tools || '', suggestions: generatedData.zria || [], details: '' },
          katzir: { activity: generatedData.katzir?.[0]?.activity || '', tools: generatedData.katzir?.[0]?.tools || '', suggestions: generatedData.katzir || [], details: '' }
        });
        setActiveTab('harish');
        setCurrentStep('editor');
      } else {
        throw new Error("לא התקבלה תשובה מה-AI.");
      }
    } catch (error: any) {
      console.error("Error:", error);
      setErrorMsg(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  const generatePhaseAI = async (phaseId: string) => {
    if (!lessonDetails.topic || !lessonDetails.subject || !lessonDetails.ageGroup) {
      setErrorMsg("כדי לקבל הצעות מדויקות, מלא קודם את נושא השיעור, המקצוע והכיתה במסך 'פרטי השיעור'.");
      setTimeout(() => setErrorMsg(''), 4000);
      return;
    }
    setIsLoading(phaseId);
    setErrorMsg('');
    const phaseConfig = (PHASES as any)[phaseId];
    
    const contextAddition = lessonDetails.additionalContext 
      ? `\nהתבסס באופן ישיר על חומרי העזר הבאים שהוזנו על ידי המורה:\n"""\n${lessonDetails.additionalContext}\n"""\n` 
      : '';

    const promptText = `אתה מומחה פדגוגי. הצע 3 אפשרויות שונות ומגוונות לשלב ה"${phaseConfig.title}" במערך שיעור סינכרוני.
      מקצוע: ${lessonDetails.subject} | נושא השיעור: ${lessonDetails.topic} | כיתה: ${lessonDetails.ageGroup} | מטרת השלב הזה היא: ${phaseConfig.goal}. 
      ${contextAddition}
      עבור כל אפשרות, כתוב תיאור פעילות פרקטי וברור של 2-3 משפטים בלבד והצע 1-3 כלים טכנולוגיים קונקרטיים.
      שלב רעיונות יצירתיים הכוללים שימוש בכלי AI (כמו יצירת תמונות, הלחנת שירים, או יצירת תוכן לרשתות חברתיות כמו אינסטגרם) כחלק מההצעות.
      החזר בפורמט JSON בלבד (מערך של options). כתוב בטקסט פשוט בלבד ללא תגיות HTML בשום צורה.`;

    try {
      const response = await genAI.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: promptText,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: { options: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { activity: { type: Type.STRING }, tools: { type: Type.STRING } } } } },
            required: ["options"]
          }
        }
      });

      const jsonText = response.text;
      if (jsonText) {
        const generatedData = JSON.parse(jsonText);
        const newOptions = generatedData.options || [];
        setPlanData(prev => ({
          ...prev, [phaseId]: { ...(prev as any)[phaseId], activity: newOptions[0]?.activity || (prev as any)[phaseId].activity, tools: newOptions[0]?.tools || (prev as any)[phaseId].tools, suggestions: newOptions, details: '' }
        }));
      }
    } catch (error) {
      console.error("Error:", error);
      setErrorMsg(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  const generateActivityDetailsAI = async (phaseId: string) => {
    const activity = (planData as any)[phaseId].activity;
    if (!activity) {
      setErrorMsg("אנא כתוב או בחר פעילות לפני בקשת הסבר.");
      setTimeout(() => setErrorMsg(''), 4000); return;
    }
    setIsDetailLoading(phaseId);
    setErrorMsg('');
    const phaseConfig = (PHASES as any)[phaseId];
    
    const contextAddition = lessonDetails.additionalContext 
      ? `\nלצורך ההסבר, תוכל להתייחס לחומרי העזר הבאים של השיעור:\n"""\n${lessonDetails.additionalContext}\n"""\n` 
      : '';

    const promptText = `אתה מומחה פדגוגי. המורה בחר את הפעילות הבאה לשלב "${phaseConfig.title}": "${activity}"
      ${contextAddition}
      ספק הוראות ביצוע ב-3 עד 4 נקודות קצרות וענייניות בעזרת מקפים (-). התייחס ספציפית לכלי הטכנולוגי שמוצע ואיך להפעיל אותו טכנית.
      בלי הקדמות וסיכומים, ובלי תגיות HTML בכלל. החזר את התשובה בפורמט JSON בשדה "details".`;

    try {
      const response = await genAI.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: promptText,
        config: {
          responseMimeType: "application/json",
          responseSchema: { type: Type.OBJECT, properties: { details: { type: Type.STRING } }, required: ["details"] }
        }
      });

      const jsonText = response.text;
      if (jsonText) {
        const generatedData = JSON.parse(jsonText);
        handlePlanChange(phaseId, 'details', generatedData.details);
      }
    } catch (error) {
      console.error("Error:", error);
      setErrorMsg(getErrorMessage(error));
    } finally {
      setIsDetailLoading(false);
    }
  };

  // ייצור מצגת PowerPoint (PPTX) אמתית
  const generateSlideConceptsAI = async () => {
    if (!lessonDetails.topic) {
      setErrorMsg("אנא מלאו את נושא השיעור כדי לקבל הצעות.");
      return;
    }
    setIsConceptsLoading(true);
    setErrorMsg('');
    try {
      const prompt = `אתה מומחה פדגוגי. הצע 5-8 מושגי מפתח או נושאים מרכזיים שחובה לכלול במצגת על הנושא הבא:
        נושא: ${lessonDetails.topic} | מקצוע: ${lessonDetails.subject} | כיתה: ${lessonDetails.ageGroup}
        החזר את המושגים כרשימה מופרדת בפסיקים בלבד, ללא מספור וללא הקדמות. כתוב בעברית.`;

      const response = await genAI.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });

      const concepts = response.text?.trim();
      if (concepts) {
        setLessonDetails(prev => ({
          ...prev,
          slideTopics: prev.slideTopics ? `${prev.slideTopics}, ${concepts}` : concepts
        }));
      }
    } catch (error: any) {
      console.error("Concepts Error:", error);
      setErrorMsg(getErrorMessage(error));
    } finally {
      setIsConceptsLoading(false);
    }
  };

  const generatePresentationPptx = async () => {
    if (!isLibsReady || !(window as any).PptxGenJS) {
      setErrorMsg("מערכת ייצור המצגות עדיין נטענת... נסה שוב בעוד רגע.");
      setTimeout(() => setErrorMsg(''), 4000);
      return;
    }

    if (!lessonDetails.topic || !lessonDetails.subject || !lessonDetails.ageGroup) {
      setErrorMsg("אנא מלא מקצוע, נושא וכיתה במסך 'פרטי השיעור' כדי לחולל מצגת.");
      setTimeout(() => setErrorMsg(''), 4000);
      return;
    }

    setIsSlideLoading(true);
    setErrorMsg('');
    
    const contextAddition = lessonDetails.additionalContext 
      ? `\nהשתמש בחומרי העזר הבאים כבסיס לתוכן שיופיע במצגת:\n"""\n${lessonDetails.additionalContext}\n"""\n` 
      : '';

    const topicsAddition = lessonDetails.slideTopics
      ? `\nהשקפים צריכים לעסוק בנושאים/מושגים הבאים (לפי הסדר): ${lessonDetails.slideTopics}\n`
      : '\nבחר באופן אוטומטי 10 נושאים/מושגים מרכזיים הקשורים לנושא השיעור.\n';

    const promptText = `אתה מומחה ליצירת תוכן למצגות. כתוב תוכן ל-10 שקפים עבור שיעור בנושא ${lessonDetails.topic} (מקצוע: ${lessonDetails.subject}, כיתה: ${lessonDetails.ageGroup}).
      ${contextAddition}
      ${topicsAddition}
      חוקים:
      - המשפטים בשקפים חייבים להיות תמציתיים וקצרים מאוד (עד 10 מילים למשפט).
      - צור בדיוק 10 שקפים.
      החזר מערך JSON שבו כל שקף מכיל:
      1. title: כותרת השקף.
      2. content: מערך של 3-4 נקודות קצרות שיופיעו בשקף.`;

    try {
      const response = await genAI.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: promptText,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                content: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ["title", "content"]
            }
          }
        }
      });

      const jsonText = response.text;
      if (jsonText) {
        const slidesData = JSON.parse(jsonText);
        
        let pres = new (window as any).PptxGenJS();
        pres.rtlMode = true; 
        pres.layout = 'LAYOUT_16x9';

        let slideTitle = pres.addSlide();
        slideTitle.background = { color: "0F172A" };
        slideTitle.addText(lessonDetails.topic, { 
          x: "10%", y: "35%", w: "80%", fontSize: 54, bold: true, color: "38BDF8", align: "center", rtlMode: true
        });
        slideTitle.addText(`${lessonDetails.subject}  |  ${lessonDetails.ageGroup}`, { 
          x: "10%", y: "60%", w: "80%", fontSize: 24, color: "F8FAFC", align: "center", rtlMode: true
        });

        slidesData.forEach((s: any) => {
          let slide = pres.addSlide();
          slide.background = { color: "F8FAFC" }; 
          
          slide.addText(s.title, { 
            x: "5%", y: "8%", w: "90%", fontSize: 36, bold: true, color: "0F172A", align: "right", rtlMode: true
          });
          
          slide.addShape(pres.ShapeType.line, { x: "5%", y: "18%", w: "90%", h: 0, line: { color: "38BDF8", width: 3 } });

          let bulletPoints = s.content.map((text: string) => ({ 
            text: text, 
            options: { bullet: true, fontSize: 24, color: "333333", breakLine: true, rtlMode: true, align: "right" } 
          }));
          
          slide.addText(bulletPoints, { 
            x: "5%", y: "25%", w: "90%", h: "60%", align: "right", valign: "top", lineSpacing: 48, rtlMode: true
          });
        });

        let slideEnd = pres.addSlide();
        slideEnd.background = { color: "0F172A" };
        slideEnd.addText("שאלות?", { 
          x: "10%", y: "40%", w: "80%", fontSize: 60, bold: true, color: "38BDF8", align: "center", rtlMode: true
        });
        slideEnd.addText("מוכנים? עוברים לעבודה פעילה!", { 
          x: "10%", y: "60%", w: "80%", fontSize: 28, color: "F8FAFC", align: "center", rtlMode: true
        });

        pres.writeFile({ fileName: `מצגת_${lessonDetails.topic}.pptx` });
      }
    } catch (error) {
      console.error("Error generating PPTX:", error);
      setErrorMsg(getErrorMessage(error));
      setTimeout(() => setErrorMsg(''), 4000);
    } finally {
      setIsSlideLoading(false);
    }
  };

  // -------------- DOWNLOAD FUNCTIONS -------------- //

  const downloadPdf = () => {
    // In iframe environments like AI Studio, window.print() can sometimes be blocked.
    // Opening a new window and printing from there is more reliable.
    const printWindow = window.open('', '_blank');
    
    const content = document.getElementById('printable-area')?.innerHTML;
    if (!content) {
      setErrorMsg("לא נמצא תוכן להדפסה.");
      return;
    }

    if (!printWindow) {
      // Fallback to direct print if popup is blocked
      window.print();
      return;
    }
    
    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map(s => s.outerHTML)
      .join('');

    printWindow.document.write(`
      <html dir="rtl">
        <head>
          <title>מערך שיעור - מודל חז"ק</title>
          <link rel="preconnect" href="https://fonts.googleapis.com">
          <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
          <link href="https://fonts.googleapis.com/css2?family=Heebo:wght@300;400;500;700;900&display=swap" rel="stylesheet">
          ${styles}
          <style>
            body { 
              font-family: "Heebo", sans-serif; 
              background: white !important; 
              padding: 40px !important; 
              direction: rtl;
            }
            #printable-area { display: block !important; }
            .no-print { display: none !important; }
            @media print {
              body { padding: 0 !important; }
              .no-print { display: none !important; }
              @page { margin: 1cm; }
            }
          </style>
        </head>
        <body>
          <div id="printable-area">
            ${content}
          </div>
          <script>
            window.onload = () => {
              setTimeout(() => {
                window.print();
                // We don't close immediately to allow the print dialog to stay open
                window.onafterprint = () => window.close();
              }, 800);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const printPlan = () => {
    window.print();
  };

  const downloadPlan = () => {
    const element = document.createElement("a");
    const fileContent = `מערך שיעור סינכרוני - מודל חז"ק
==================================
מקצוע: ${lessonDetails.subject || '-'} | נושא: ${lessonDetails.topic || '-'} | כיתה: ${lessonDetails.ageGroup || '-'}
----------------------------------
🟢 שלב ה'חריש' (טרום שיעור)
פעילות:
${planData.harish.activity || 'טרם הוזנה פעילות'}
כלים: ${planData.harish.tools || '-'}${planData.harish.details ? `\n\nהסבר מפורט:\n${planData.harish.details}` : ''}
----------------------------------
🔵 שלב ה'זריעה' (הקנייה פעילה)
פעילות:
${planData.zria.activity || 'טרם הוזנה פעילות'}
כלים: ${planData.zria.tools || '-'}${planData.zria.details ? `\n\nהסבר מפורט:\n${planData.zria.details}` : ''}
----------------------------------
🟠 שלב ה'קציר' (עיבוד ותרגול)
פעילות:
${planData.katzir.activity || 'טרם הוזנה פעילות'}
כלים: ${planData.katzir.tools || '-'}${planData.katzir.details ? `\n\nהסבר מפורט:\n${planData.katzir.details}` : ''}`;

    const file = new Blob([fileContent], {type: 'text/plain;charset=utf-8'});
    element.href = URL.createObjectURL(file);
    element.download = `מערך_חזק_${lessonDetails.topic || 'שיעור'}.txt`;
    document.body.appendChild(element);
    element.click();
  };

  const downloadLatex = () => {
    const escapeLatex = (text: string) => {
      if (!text) return '';
      return text.replace(/%/g, '\\%').replace(/\$/g, '\\$').replace(/&/g, '\\&').replace(/#/g, '\\#').replace(/_/g, '\\_').replace(/\{/g, '\\{').replace(/\}/g, '\\}').replace(/\n/g, '\\\\ \n');
    };

    const latexContent = `\\documentclass[11pt, a4paper]{article}
% --- UNIVERSAL PREAMBLE BLOCK ---
\\usepackage[a4paper, top=2.5cm, bottom=2.5cm, left=2cm, right=2cm]{geometry}
\\usepackage{fontspec}
\\usepackage[hebrew, bidi=basic, provide=*]{babel}
\\babelprovide[import, onchar=ids fonts]{hebrew}
\\babelprovide[import, onchar=ids fonts]{english}
\\babelfont{rm}{Noto Sans}
\\babelfont[hebrew]{rm}{Noto Sans Hebrew}
\\usepackage{enumitem}
\\setlist[itemize]{label=-}

\\begin{document}

\\begin{center}
{\\Huge \\textbf{מערך שיעור סינכרוני - מודל חז"ק}} \\\\[0.6cm]
{\\Large \\textbf{נושא:} ${escapeLatex(lessonDetails.topic) || '-'} \\quad|\\quad \\textbf{מקצוע:} ${escapeLatex(lessonDetails.subject) || '-'} \\quad|\\quad \\textbf{כיתה:} ${escapeLatex(lessonDetails.ageGroup) || '-'}} \\\\[0.3cm]
{\\large \\textbf{משך השיעור:} ${escapeLatex(lessonDetails.duration) || '-'}}
\\end{center}

\\vspace{1cm}

\\section*{שלב ה'חריש' (טרום שיעור)}
\\textbf{פעילות:}
${escapeLatex(planData.harish.activity) || 'טרם הוזנה פעילות'}

\\vspace{0.2cm}
\\textbf{כלים:} ${escapeLatex(planData.harish.tools) || '-'}
${planData.harish.details ? `\\\\ \\\\ \\textbf{הסבר מפורט:}\\\\ ${escapeLatex(planData.harish.details)}` : ''}

\\vspace{0.5cm}
\\hrule
\\vspace{0.5cm}

\\section*{שלב ה'זריעה' (הקנייה פעילה)}
\\textbf{פעילות:}
${escapeLatex(planData.zria.activity) || 'טרם הוזנה פעילות'}

\\vspace{0.2cm}
\\textbf{כלים:} ${escapeLatex(planData.zria.tools) || '-'}
${planData.zria.details ? `\\\\ \\\\ \\textbf{הסבר מפורט:}\\\\ ${escapeLatex(planData.zria.details)}` : ''}

\\vspace{0.5cm}
\\hrule
\\vspace{0.5cm}

\\section*{שלב ה'קציר' (עיבוד ותרגול)}
\\textbf{פעילות:}
${escapeLatex(planData.katzir.activity) || 'טרם הוזנה פעילות'}

\\vspace{0.2cm}
\\textbf{כלים:} ${escapeLatex(planData.katzir.tools) || '-'}
${planData.katzir.details ? `\\\\ \\\\ \\textbf{הסבר מפורט:}\\\\ ${escapeLatex(planData.katzir.details)}` : ''}

\\end{document}`;

    const element = document.createElement("a");
    const file = new Blob([latexContent], {type: 'application/x-tex;charset=utf-8'});
    element.href = URL.createObjectURL(file);
    element.download = `מערך_חזק_${lessonDetails.topic || 'שיעור'}.tex`;
    document.body.appendChild(element);
    element.click();
  };

  return (
    <div dir="rtl" className="min-h-screen bg-lilac-50 text-slate-800 font-sans selection:bg-lilac-200 selection:text-lilac-400 antialiased">
      
      {/* Top Navbar */}
      <header className="bg-white/90 border-b border-lilac-100 px-6 py-4 flex items-center justify-between backdrop-blur-md sticky top-0 z-50 shadow-sm">
        <div className="flex items-center gap-4">
          <button 
            onClick={resetPlan}
            className="flex items-center gap-2 px-4 py-2.5 bg-lilac-300 text-white hover:bg-lilac-400 rounded-2xl text-sm font-semibold transition-all shadow-lg shadow-lilac-200 active:scale-95"
          >
            <PlusCircle size={18} /> מערך חדש
          </button>
          <button 
            onClick={() => setIsSavedPlansModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-lilac-200 text-slate-600 hover:border-lilac-300 hover:text-lilac-400 rounded-2xl text-sm font-semibold transition-all shadow-sm active:scale-95"
          >
            <FolderOpen size={18} /> המערכים שלי
          </button>
          <div className="hidden sm:flex items-center gap-4 border-r border-lilac-100 pr-4">
            <div className="bg-lilac-300 p-2 rounded-2xl text-white shadow-lg shadow-lilac-200">
              <Sparkles size={20} />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-slate-800 font-serif leading-none">מודל חז"ק להוראה מרחוק</h1>
              <p className="text-[10px] font-medium text-lilac-400 mt-1">נוצר ע"י ענת ברון לוביש</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {/* Step Navigation */}
          <div className="flex items-center gap-2 bg-white/50 p-1.5 rounded-2xl border border-lilac-100">
            <button 
              onClick={() => setCurrentStep('setup')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${currentStep === 'setup' ? 'bg-lilac-300 text-white shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <FileEdit size={16} /> 
              <span className="hidden md:inline">הגדרות שיעור</span>
            </button>
            
            <button 
              onClick={() => setCurrentStep('editor')}
              disabled={!lessonDetails.subject || !lessonDetails.topic}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${currentStep === 'editor' ? 'bg-lilac-300 text-white shadow-sm' : 'text-slate-400 hover:text-slate-600'} disabled:opacity-50`}
            >
              <Layout size={16} /> 
              <span className="hidden md:inline">תכנון השיעור</span>
            </button>
          </div>

          <div className="w-px h-6 bg-lilac-100 mx-1"></div>

          {/* Export Group (Only in Editor) */}
          {currentStep === 'editor' && (
            <div className="flex items-center gap-2">
              <button 
                onClick={saveCurrentPlan}
                title="שמור מערך באפליקציה"
                className="flex items-center gap-2 px-4 py-2 bg-lilac-50 border border-lilac-200 text-lilac-400 hover:bg-lilac-300 hover:text-white rounded-xl text-sm font-semibold transition-all shadow-sm active:scale-95"
              >
                <Save size={18} /> 
                <span className="hidden lg:inline">שמור</span>
              </button>
              
              <button 
                onClick={downloadPdf}
                title="הדפס או שמור כ-PDF"
                className="flex items-center gap-2 px-4 py-2 bg-white border border-lilac-100 text-slate-600 hover:border-lilac-300 hover:text-lilac-300 rounded-xl text-sm font-semibold transition-all shadow-sm active:scale-95"
              >
                <FileDown size={18} /> 
                <span className="hidden lg:inline">PDF</span>
              </button>
              
              <div className="hidden sm:flex items-center gap-1 bg-white/50 p-1.5 rounded-xl border border-lilac-100">
                <button 
                  onClick={downloadPlan}
                  title="שמור כקובץ טקסט"
                  className="p-2 text-slate-500 hover:text-lilac-300 hover:bg-white rounded-lg transition-all"
                >
                  <FileText size={20} />
                </button>
                <button 
                  onClick={downloadLatex}
                  title="שמור כקובץ LaTeX"
                  className="p-2 text-slate-500 hover:text-lilac-300 hover:bg-white rounded-lg transition-all"
                >
                  <FileCode size={20} />
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-12 space-y-12">
        
        {currentStep === 'setup' ? (
          /* STEP 1: SETUP */
          <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="text-center space-y-4">
              <h2 className="text-4xl font-semibold text-slate-800 font-serif tracking-tight">הגדרות <span className="text-lilac-300 italic">השיעור</span></h2>
              <p className="text-slate-400 text-lg max-w-2xl mx-auto leading-relaxed font-medium">
                הגדירו את הבסיס לשיעור שלכם והעלו חומרי עזר. ה-AI ישתמש במידע זה כדי לבנות מערך שיעור מותאם אישית.
              </p>
            </div>

            <div className="bg-white rounded-[2.5rem] border border-lilac-100 shadow-xl shadow-lilac-200/20 overflow-hidden">
              <div className="p-8 md:p-12">
                <div className="mb-10">
                  <h2 className="text-3xl font-semibold text-slate-800 font-serif flex items-center gap-3 mb-2">
                    <FileEdit size={32} className="text-lilac-300"/> פרטי השיעור
                  </h2>
                  <p className="text-slate-400 font-medium">הגדירו את הבסיס לשיעור שלכם וה-AI יעזור לכם לבנות את השאר.</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">מקצוע *</label>
                    <select 
                      name="subject" value={lessonDetails.subject} onChange={handleDetailsChange}
                      className="w-full p-4 border border-lilac-100 rounded-2xl outline-none focus:ring-4 focus:ring-lilac-200/10 focus:border-lilac-200 transition-all bg-white font-medium text-slate-600 appearance-none shadow-sm"
                    >
                      <option value="" disabled>בחר מקצוע...</option>
                      {SUBJECTS.map(subj => <option key={subj} value={subj}>{subj}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">נושא השיעור *</label>
                    <input 
                      name="topic" value={lessonDetails.topic} onChange={handleDetailsChange}
                      placeholder="לדוגמה: משוואות ממעלה שנייה"
                      className="w-full p-4 border border-lilac-100 rounded-2xl outline-none focus:ring-4 focus:ring-lilac-200/10 focus:border-lilac-200 transition-all font-medium text-slate-600 shadow-sm placeholder:text-slate-300"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">שכבת גיל / כיתה *</label>
                    <select 
                      name="ageGroup" value={lessonDetails.ageGroup} onChange={handleDetailsChange}
                      className="w-full p-4 border border-lilac-100 rounded-2xl outline-none focus:ring-4 focus:ring-lilac-200/10 focus:border-lilac-200 transition-all bg-white font-medium text-slate-600 appearance-none shadow-sm"
                    >
                      <option value="" disabled>בחר כיתה...</option>
                      {GRADES.map(grade => <option key={grade} value={grade}>{grade}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">משך השיעור (דקות) *</label>
                    <select 
                      name="duration" value={lessonDetails.duration} onChange={handleDetailsChange}
                      className="w-full p-4 border border-lilac-100 rounded-2xl outline-none focus:ring-4 focus:ring-lilac-200/10 focus:border-lilac-200 transition-all bg-white font-medium text-slate-600 appearance-none shadow-sm"
                    >
                      <option value="45 דקות">45 דקות</option>
                      <option value="60 דקות">60 דקות</option>
                      <option value="90 דקות">90 דקות (שיעור כפול)</option>
                    </select>
                  </div>
                </div>

                {/* אזור העלאת חומרים */}
                <div className="mt-12 bg-white/50 rounded-[2rem] p-8 border border-lilac-100 relative">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 gap-4">
                    <div>
                      <label className="text-lg font-semibold text-slate-800 flex items-center gap-3 font-serif">
                        <BookOpen size={24} className="text-lilac-300"/> תוכן נוסף / חומרי עזר
                      </label>
                      <p className="text-sm text-slate-500 font-medium mt-1">
                        הדביקו טקסט או העלו קבצים כדי שה-AI יתבסס עליהם.
                      </p>
                    </div>
                    <label className={`cursor-pointer border border-lilac-100 text-slate-600 px-6 py-3 rounded-2xl text-sm font-semibold flex items-center justify-center gap-3 transition-all shadow-sm w-fit ${isFileLoading ? 'bg-slate-50 opacity-50 cursor-not-allowed' : 'bg-white hover:border-lilac-300 hover:text-lilac-300'}`}>
                      {isFileLoading ? <Loader2 size={20} className="text-lilac-300 animate-spin" /> : <Upload size={20} className="text-lilac-300" />} 
                      {isFileLoading ? 'קורא קובץ...' : 'העלה קובץ'}
                      <input 
                        type="file" 
                        accept=".txt,.csv,.md,.pdf,.docx,.pptx" 
                        className="hidden" 
                        onChange={handleFileUpload}
                        disabled={isFileLoading} 
                      />
                    </label>
                  </div>
                  
                  <textarea 
                    name="additionalContext" 
                    value={lessonDetails.additionalContext} 
                    onChange={handleDetailsChange}
                    placeholder="הדבק או הקלד תוכן נוסף כאן..."
                    className={`w-full p-6 border border-lilac-100 rounded-2xl outline-none focus:ring-4 focus:ring-lilac-200/10 focus:border-lilac-200 transition-all min-h-[180px] resize-y bg-white text-base font-medium text-slate-600 shadow-inner placeholder:text-slate-300 ${isFileLoading ? 'opacity-50' : ''}`}
                    disabled={isFileLoading}
                  ></textarea>
                </div>

                <div className="mt-12 flex flex-col sm:flex-row justify-center gap-6">
                  <button 
                    onClick={generateFullPlanAI}
                    disabled={isLoading === 'all'}
                    className="bg-lilac-300 hover:bg-lilac-400 disabled:bg-lilac-200 text-white px-10 py-4 rounded-2xl font-semibold flex items-center justify-center gap-3 shadow-xl shadow-lilac-200/20 transition-all hover:scale-[1.05] active:scale-95 group"
                  >
                    {isLoading === 'all' ? <Loader2 size={24} className="animate-spin" /> : <Sparkles size={24} />}
                    צור מערך מלא ב-AI
                  </button>
                  <button 
                    onClick={() => {
                      if (lessonDetails.subject && lessonDetails.topic) {
                        setCurrentStep('editor');
                      } else {
                        setErrorMsg('אנא מלאו מקצוע ונושא כדי להמשיך');
                      }
                    }}
                    className="bg-slate-800 hover:bg-slate-700 text-white px-12 py-4 rounded-2xl font-semibold flex items-center justify-center gap-3 shadow-xl shadow-slate-100 transition-all hover:scale-[1.05] active:scale-95 group"
                  >
                    המשך לתכנון ידני <ArrowLeft size={24} className="group-hover:translate-x-[-4px] transition-transform" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* STEP 2: EDITOR */
          <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex justify-start">
              <button 
                onClick={() => setCurrentStep('setup')}
                className="flex items-center gap-2 px-4 py-2 text-slate-400 hover:text-slate-700 font-semibold transition-all"
              >
                <ArrowRight size={18} /> חזרה להגדרות
              </button>
            </div>
            {/* Intro & Cards Selection */}
            <div className="text-center space-y-8">
              <div className="space-y-4">
                <h2 className="text-4xl font-semibold text-slate-800 font-serif tracking-tight">תכנון שיעור <span className="text-sage-green italic">חז״ק</span></h2>
                <p className="text-slate-400 text-lg max-w-2xl mx-auto leading-relaxed font-medium">
                  מודל חז״ק נועד להפוך את הלמידה מרחוק מפאסיבית לפעילה. 
                  שלושת השלבים מבטיחים מעורבות מתמדת של התלמידים.
                </p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {Object.values(PHASES).map((phase) => (
                  <button
                    key={phase.id}
                    onClick={() => setActiveTab(phase.id)}
                    className={`p-8 rounded-[2rem] border bg-white transition-all flex flex-col items-center justify-center text-center gap-4 group relative overflow-hidden
                      ${activeTab === phase.id ? phase.theme.border + ' shadow-xl shadow-lilac-200/20 scale-[1.02] ring-4 ring-opacity-10 ' + phase.theme.ring.replace('focus-within:', '') : 'border-lilac-100 shadow-sm hover:border-lilac-200 hover:shadow-md'}
                    `}
                  >
                    <div className={`p-4 rounded-2xl transition-all ${activeTab === phase.id ? phase.theme.bgHeader + ' text-white shadow-lg' : 'bg-lilac-50 text-slate-400 group-hover:bg-lilac-100 group-hover:text-lilac-300'}`}>
                      <phase.icon size={32} />
                    </div>
                    <div>
                      <h3 className={`font-semibold text-xl font-serif ${activeTab === phase.id ? 'text-slate-800' : 'text-slate-600'}`}>{phase.title}</h3>
                      <p className="text-sm text-slate-400 mt-1 font-medium">{phase.subtitle}</p>
                    </div>
                    {(planData as any)[phase.id].activity && (
                      <div className="absolute top-4 left-4 bg-sage-green text-white p-1 rounded-full shadow-sm">
                        <CheckCircle2 size={16} />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Dynamic Content Area */}
            <div className="bg-white rounded-[2.5rem] border border-lilac-100 shadow-xl shadow-lilac-200/20 overflow-hidden">
              
              {errorMsg && (
                <div className="bg-lilac-100/20 text-lilac-400 p-4 flex items-center justify-center gap-3 text-sm font-semibold border-b border-lilac-100">
                  <AlertCircle size={20} /> {errorMsg}
                </div>
              )}

          {activeTab === 'harish' || activeTab === 'zria' || activeTab === 'katzir' ? (
            // Phase Editor Views
            <div>
              {/* Colored Header */}
              <div className={`${(PHASES as any)[activeTab].theme.bgHeader} p-8 text-white flex justify-between items-center relative overflow-hidden`}>
                <div className="relative z-10">
                  <h2 className="text-3xl font-semibold flex items-center gap-3 font-serif">
                    שלב ה{(PHASES as any)[activeTab].title} <span className="text-white/60 font-sans text-xl">/</span> {(PHASES as any)[activeTab].subtitle.split(' - ')[0]}
                  </h2>
                  <p className="text-base font-medium opacity-90 mt-2 max-w-2xl">
                    {(PHASES as any)[activeTab].subtitle.split(' - ')[1]} • {(PHASES as any)[activeTab].duration}
                  </p>
                </div>
                <div className="absolute -right-4 -bottom-4 opacity-10 transform rotate-12">
                  {React.createElement((PHASES as any)[activeTab].icon, { size: 160 })}
                </div>
              </div>

              <div className="p-8 md:p-12 space-y-10">
                {/* Goal Box */}
                <div className={`${(PHASES as any)[activeTab].theme.bgLight} text-slate-700 p-6 rounded-2xl text-base font-semibold border border-current/10 shadow-sm`}>
                  <span className="uppercase tracking-widest text-xs opacity-60 block mb-1">המטרה הפדגוגית</span>
                  {(PHASES as any)[activeTab].goal}
                </div>
                
                {/* Presentation PPTX Button - ONLY IN ZRIA */}
                {activeTab === 'zria' && (
                  <div className="bg-slate-800 p-8 rounded-[2rem] shadow-xl shadow-lilac-200/5 border border-slate-700 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-sage-green/10 blur-[100px] rounded-full -mr-32 -mt-32 transition-all group-hover:bg-sage-green/20"></div>
                    <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8">
                      <div className="max-w-xl">
                        <h4 className="text-2xl font-semibold text-white flex items-center gap-3 font-serif">
                          <Presentation size={32} className="text-sage-green" /> מצגת הקנייה חכמה
                        </h4>
                        <p className="text-slate-400 font-medium mt-2">המערכת תייצר עבורכם מצגת PowerPoint מקצועית (10 שקפים) המבוססת על נושאי השיעור, מוכנה להצגה או לעריכה נוספת.</p>
                      </div>
                      <button 
                        onClick={generatePresentationPptx}
                        disabled={isSlideLoading}
                        className="bg-sage-green hover:bg-sage-green/90 text-white px-8 py-4 rounded-2xl font-semibold flex items-center gap-3 shadow-xl shadow-sage-green/20 transition-all hover:scale-[1.05] active:scale-95 disabled:opacity-50 whitespace-nowrap text-lg"
                      >
                        {isSlideLoading ? <Loader2 size={24} className="animate-spin" /> : <Sparkles size={24} />}
                        {isSlideLoading ? 'מכין קובץ...' : 'חולל מצגת עכשיו'}
                      </button>
                    </div>
                    
                    <div className="mt-8 bg-white/5 p-6 rounded-2xl border border-white/10 relative z-10">
                      <div className="flex justify-between items-center mb-3">
                        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">
                          דגשים ספציפיים לשקפים (אופציונלי)
                        </label>
                        <button 
                          onClick={generateSlideConceptsAI}
                          disabled={isConceptsLoading || !lessonDetails.topic}
                          className="text-[10px] font-semibold text-sage-green hover:text-sage-green/80 flex items-center gap-1.5 transition-all disabled:opacity-50"
                        >
                          {isConceptsLoading ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                          הצע מושגים רלוונטיים
                        </button>
                      </div>
                      <textarea 
                        name="slideTopics"
                        value={lessonDetails.slideTopics}
                        onChange={handleDetailsChange}
                        placeholder="לדוגמה: הגדרה, דוגמה ראשונה, תרגיל כיתה, סיכום ביניים..."
                        className="w-full p-4 bg-slate-700 border border-slate-600 rounded-xl text-white text-sm outline-none focus:ring-2 focus:ring-sage-green/50 focus:border-sage-green transition-all min-h-[100px] placeholder:text-slate-500"
                      />
                    </div>
                  </div>
                )}

                {/* AI Generator Button inside Phase */}
                <div className="flex justify-end pt-4">
                  <button 
                    onClick={() => generatePhaseAI(activeTab)}
                    disabled={isLoading === activeTab || !lessonDetails.subject || !lessonDetails.topic}
                    className="bg-lilac-300 hover:bg-lilac-400 text-white font-semibold px-8 py-3.5 rounded-2xl flex items-center gap-3 shadow-xl shadow-lilac-200/20 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed group"
                  >
                    {isLoading === activeTab ? <Loader2 size={20} className="animate-spin"/> : <Sparkles size={20} className="text-lilac-100 group-hover:rotate-12 transition-transform" />}
                    {isLoading === activeTab ? 'חושב...' : 'AI ✨ הצע רעיונות לשלב זה'}
                  </button>
                </div>

                {/* Suggestions Cards (if exist) */}
                {(planData as any)[activeTab].suggestions?.length > 0 && (
                  <div className="mb-12 p-8 bg-lilac-50 rounded-[2rem] border border-lilac-100 shadow-inner">
                    <h4 className="text-lg font-semibold text-slate-800 mb-6 flex items-center gap-3 font-serif">
                      <Sparkles size={24} className="text-lilac-300" /> בחרו את הכיוון המועדף עליכם:
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {(planData as any)[activeTab].suggestions.map((opt: any, idx: number) => {
                        const isSelected = (planData as any)[activeTab].activity === opt.activity;
                        return (
                          <div 
                            key={idx}
                            onClick={() => {
                              handlePlanChange(activeTab, 'activity', opt.activity);
                              handlePlanChange(activeTab, 'tools', opt.tools);
                              handlePlanChange(activeTab, 'details', '');
                            }}
                            className={`cursor-pointer border p-6 rounded-2xl transition-all relative flex flex-col h-full ${
                              isSelected 
                                ? 'border-lilac-300 bg-white shadow-xl shadow-lilac-200/20 scale-[1.02] z-10' 
                                : 'border-lilac-100 bg-white hover:border-lilac-200 hover:shadow-md opacity-80 hover:opacity-100'
                            }`}
                          >
                            <div className="flex justify-between items-center mb-4">
                              <div className={`font-semibold text-xs uppercase tracking-widest ${isSelected ? 'text-lilac-300' : 'text-slate-400'}`}>אפשרות {idx + 1}</div>
                              {isSelected ? <CheckCircle2 size={24} className="text-sage-green" /> : <div className="w-6 h-6 rounded-full border border-lilac-100"></div>}
                            </div>
                            <p className="text-base text-slate-600 font-medium leading-relaxed mb-6 flex-grow" title={opt.activity}>{opt.activity}</p>
                            <div className="text-xs text-lilac-400 font-semibold bg-lilac-50 px-3 py-1.5 rounded-xl inline-flex items-center gap-2 w-fit">
                              <Pointer size={14} /> {opt.tools}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Activity Editor */}
                <div className="space-y-4">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">תיאור הפעילות הנבחרת *</label>
                  <div className={`relative border border-lilac-100 rounded-2xl overflow-hidden transition-all bg-white shadow-sm focus-within:ring-4 focus-within:ring-lilac-200/10 focus-within:border-lilac-200`}>
                    <textarea 
                      value={(planData as any)[activeTab].activity}
                      onChange={(e) => handlePlanChange(activeTab, 'activity', e.target.value)}
                      placeholder="תאר את הפעילות שתתבצע בשלב זה..."
                      className="w-full p-6 min-h-[160px] outline-none resize-y text-slate-600 font-medium text-lg placeholder:text-slate-300"
                    />
                  </div>
                  
                  <div className="mt-4">
                    <button 
                      onClick={() => generateActivityDetailsAI(activeTab)}
                      disabled={isDetailLoading === activeTab || !(planData as any)[activeTab].activity}
                      className="text-sm font-semibold text-lilac-300 hover:text-lilac-400 flex items-center gap-2 transition-all hover:translate-x-[-4px] disabled:opacity-50"
                    >
                      {isDetailLoading === activeTab ? <Loader2 size={18} className="animate-spin" /> : <MessageCircleQuestion size={18} />}
                      {isDetailLoading === activeTab ? 'מכין הסבר מפורט...' : 'איך מבצעים את זה בפועל? (בקש הסבר מפורט מה-AI)'}
                    </button>
                    
                    {(planData as any)[activeTab].details && (
                      <div className="mt-6 p-8 bg-lilac-50 border border-lilac-100 shadow-inner rounded-2xl text-base text-slate-600 leading-relaxed whitespace-pre-wrap relative overflow-hidden font-medium">
                        <div className="absolute top-0 right-0 w-2 h-full bg-lilac-300"></div>
                        <strong className="block text-slate-800 mb-4 flex items-center gap-3 font-serif text-xl">
                          <MessageCircleQuestion size={24} className="text-lilac-300" /> מדריך לביצוע הפעילות:
                        </strong>
                        {(planData as any)[activeTab].details}
                      </div>
                    )}
                  </div>
                </div>

                {/* Tools Editor */}
                <div className="space-y-4">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">כלים טכנולוגיים מומלצים</label>
                  <input 
                    value={(planData as any)[activeTab].tools}
                    onChange={(e) => handlePlanChange(activeTab, 'tools', e.target.value)}
                    placeholder={(PHASES as any)[activeTab].toolsPlaceholder}
                    className={`w-full p-4 border border-lilac-100 rounded-2xl outline-none transition-all bg-white font-medium text-slate-600 focus:ring-4 focus:ring-lilac-200/10 focus:border-lilac-200 shadow-sm`}
                  />
                </div>

                {/* Fixed Ideas Box (fallback) */}
                {(planData as any)[activeTab].suggestions?.length === 0 && (
                  <div className="bg-slate-50/50 p-8 rounded-[2rem] border border-slate-100 shadow-inner">
                    <h4 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-3 font-serif">
                      💡 רעיונות להשראה:
                    </h4>
                    <ul className="text-base text-slate-600 space-y-3 font-medium">
                      {(PHASES as any)[activeTab].ideas.map((idea: string, idx: number) => (
                        <li key={idx} className="flex items-start gap-3">
                          <div className={`mt-2 w-2 h-2 rounded-full ${(PHASES as any)[activeTab].theme.bgHeader} shrink-0 shadow-sm`}></div>
                          {idea}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

              </div>
            </div>
          ) : null}
          </div>
        </div>
      )}
    </main>

      {/* Printable Area (Hidden in UI, visible in print) */}
      <div id="printable-area" dir="rtl" className="p-10 bg-white text-slate-800 font-sans">
        <div className="text-center border-b-4 border-lilac-300 pb-6 mb-8">
          <h1 className="text-3xl font-semibold mb-2">מערך שיעור סינכרוני - מודל חז"ק</h1>
          <div className="text-lg text-slate-500 flex justify-center gap-6">
            <span><strong>נושא:</strong> {lessonDetails.topic || '-'}</span>
            <span><strong>מקצוע:</strong> {lessonDetails.subject || '-'}</span>
            <span><strong>כיתה:</strong> {lessonDetails.ageGroup || '-'}</span>
          </div>
        </div>

        <div className="space-y-10">
          <section>
            <h2 className="text-xl font-semibold text-harish-blue mb-3 border-r-4 border-harish-blue pr-3">
              🟢 שלב ה'חריש' (טרום שיעור) - {PHASES.harish.duration}
            </h2>
            <div className="bg-lilac-50 p-5 rounded-xl border border-lilac-100">
              <p className="mb-3"><strong>פעילות:</strong> {planData.harish.activity || 'טרם הוזנה'}</p>
              <p className="mb-3"><strong>כלים:</strong> <span className="text-lilac-400 font-semibold">{planData.harish.tools || '-'}</span></p>
              {planData.harish.details && (
                <div className="mt-4 pt-4 border-t border-lilac-100">
                  <strong className="block mb-2">הסבר מפורט:</strong>
                  <div className="whitespace-pre-wrap text-slate-600 leading-relaxed">{planData.harish.details}</div>
                </div>
              )}
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-sage-green mb-3 border-r-4 border-sage-green pr-3">
              🔵 שלב ה'זריעה' (לב השיעור) - {PHASES.zria.duration}
            </h2>
            <div className="bg-lilac-50 p-5 rounded-xl border border-lilac-100">
              <p className="mb-3"><strong>פעילות:</strong> {planData.zria.activity || 'טרם הוזנה'}</p>
              <p className="mb-3"><strong>כלים:</strong> <span className="text-sage-green font-semibold">{planData.zria.tools || '-'}</span></p>
              {planData.zria.details && (
                <div className="mt-4 pt-4 border-t border-lilac-100">
                  <strong className="block mb-2">הסבר מפורט:</strong>
                  <div className="whitespace-pre-wrap text-slate-600 leading-relaxed">{planData.zria.details}</div>
                </div>
              )}
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-lilac-300 mb-3 border-r-4 border-lilac-300 pr-3">
              🟠 שלב ה'קציר' (סוף השיעור) - {PHASES.katzir.duration}
            </h2>
            <div className="bg-lilac-50 p-5 rounded-xl border border-lilac-100">
              <p className="mb-3"><strong>פעילות:</strong> {planData.katzir.activity || 'טרם הוזנה'}</p>
              <p className="mb-3"><strong>כלים:</strong> <span className="text-lilac-300 font-semibold">{planData.katzir.tools || '-'}</span></p>
              {planData.katzir.details && (
                <div className="mt-4 pt-4 border-t border-lilac-100">
                  <strong className="block mb-2">הסבר מפורט:</strong>
                  <div className="whitespace-pre-wrap text-slate-600 leading-relaxed">{planData.katzir.details}</div>
                </div>
              )}
            </div>
          </section>
        </div>

        <footer className="mt-12 pt-6 border-t border-slate-200 text-center text-slate-400 text-sm italic">
          נוצר באמצעות מתכנן שיעור חז"ק • {new Date().toLocaleDateString('he-IL')}
        </footer>
      </div>

      {/* Saved Plans Modal */}
      {isSavedPlansModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-lilac-100 flex justify-between items-center bg-lilac-50">
              <h2 className="text-2xl font-serif font-semibold text-slate-800 flex items-center gap-3">
                <FolderOpen className="text-lilac-400" /> המערכים השמורים שלי
              </h2>
              <button onClick={() => setIsSavedPlansModalOpen(false)} className="p-2 hover:bg-white rounded-full transition-colors text-slate-500">
                <X size={24} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto flex-1 bg-slate-50">
              {savedPlans.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  <FolderOpen size={48} className="mx-auto mb-4 opacity-20" />
                  <p>אין מערכים שמורים עדיין.</p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {savedPlans.map(plan => (
                    <div key={plan.id} onClick={() => loadPlan(plan)} className="bg-white p-5 rounded-2xl border border-lilac-100 shadow-sm hover:shadow-md hover:border-lilac-300 cursor-pointer transition-all group flex justify-between items-center">
                      <div>
                        <h3 className="font-semibold text-lg text-slate-800">{plan.lessonDetails.topic}</h3>
                        <p className="text-sm text-slate-500 mt-1">{plan.lessonDetails.subject} • {plan.lessonDetails.ageGroup}</p>
                        <p className="text-xs text-slate-400 mt-2">{plan.date}</p>
                      </div>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          deletePlan(plan.id, e);
                        }} 
                        className="p-3 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors md:opacity-0 md:group-hover:opacity-100" 
                        title="מחק מערך"
                      >
                        <Trash2 size={20} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
