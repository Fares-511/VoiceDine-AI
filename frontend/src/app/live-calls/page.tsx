'use client';

import React, { useState, useEffect, useRef } from 'react';
import AppShell from '@/components/layout/AppShell';
import {
  PhoneCall,
  PhoneOff,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Pause,
  Play,
  Send,
  Printer,
  AlertTriangle,
  RotateCcw,
  Hash,
  Sparkles,
  CheckCircle2,
  Signal,
  Wifi,
  Battery,
  Delete,
  Headphones,
} from 'lucide-react';

import { ApiClient, getApiBase, getWsBase } from '@/lib/api';
import { useVenue } from '@/components/venue/VenueProvider';
import { formatEGP } from '@/lib/currency';

// ── Intelligent Acoustic Echo & Self-Speech Normalizer ──
function normalizeVoiceText(text: string): string {
  if (!text) return '';
  return text
    .toLowerCase()
    // Remove Arabic diacritics / tashkeel (fatha, damma, kasra, sukun, shadda, tanween)
    .replace(/[\u064B-\u065F\u0670]/g, '')
    // Normalize alef variants (أ, إ, آ, ٱ -> ا)
    .replace(/[أإآٱ]/g, 'ا')
    // Normalize teh marbuta (ة -> ه)
    .replace(/ة/g, 'ه')
    // Normalize alef maksura (ى -> ي)
    .replace(/ى/g, 'ي')
    // Strip common punctuation and symbols
    .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()؟?،!]/g, ' ')
    // Collapse whitespace
    .replace(/\s+/g, ' ')
    .trim();
}

function isSelfEcho(
  userTranscript: string,
  recentAiUtterances: Array<{ text: string; timestamp: number }>,
  isCurrentlySpeaking: boolean,
  audioMode: 'speaker' | 'headset' = 'speaker',
  lastAiSpeechEndedAt = 0
): boolean {
  // In headset mode, AI audio cannot acoustically bleed into the microphone
  if (audioMode === 'headset') return false;

  const now = Date.now();
  // Only guard against acoustic echo while AI is actively speaking or within 650ms of reverb tail.
  // Never block legitimate caller replies spoken after the AI finished asking a question!
  const withinEchoTail = isCurrentlySpeaking || (lastAiSpeechEndedAt > 0 && now - lastAiSpeechEndedAt < 650);
  if (!withinEchoTail) return false;

  const normUser = normalizeVoiceText(userTranscript);
  if (!normUser || normUser.length < 10) return false;

  const userWords = normUser.split(' ').filter((w) => w.length > 1);
  // Short 1-2 word answers ("توصيل", "استلام", "بيبسي", "شاورما فراخ", "أيوة", "تأكيد") must NEVER be blocked!
  if (userWords.length < 3) return false;

  const timeWindowMs = 6000;
  const activeTexts: string[] = [];

  for (const item of recentAiUtterances) {
    if (now - item.timestamp > timeWindowMs) continue;

    const normAi = normalizeVoiceText(item.text);
    if (!normAi) continue;
    activeTexts.push(normAi);

    if (normUser.length >= 16 && normAi.includes(normUser)) {
      return true;
    }

    const aiWords = new Set(normAi.split(' '));
    const matchingWords = userWords.filter((w) => aiWords.has(w));
    const overlapRatio = matchingWords.length / userWords.length;

    if (overlapRatio >= 0.75) {
      return true;
    }
  }

  if (activeTexts.length > 1) {
    const combinedAi = activeTexts.join(' ');
    if (normUser.length >= 16 && combinedAi.includes(normUser)) {
      return true;
    }
    const combinedWords = new Set(combinedAi.split(' '));
    const combinedOverlap = userWords.filter((w) => combinedWords.has(w)).length / userWords.length;
    if (combinedOverlap >= 0.75) {
      return true;
    }
  }

  return false;
}

interface Message {
  id: string;
  role: 'customer' | 'assistant' | 'tool';
  content: string;
  tool_name?: string;
  latency_ms?: number;
  timestamp: string;
}

interface DraftItem {
  id: string;
  name: string;
  quantity: number;
  size?: string;
  modifiers: string[];
  special_instructions?: string;
  unit_price: number;
  price: number;
}

interface OrderDraft {
  orderNumber: string;
  status: 'DRAFT' | 'CONFIRMED' | 'SENT_TO_POS' | 'ACCEPTED' | 'CANCELLED';
  customerName: string;
  orderType?: string;
  deliveryAddress?: string;
  items: DraftItem[];
  subtotal: number;
  tax: number;
  deliveryFee: number;
  discountAmount?: number;
  total: number;
  paymentMethod: string;
}

const DEFAULT_PAYMENT_LABEL = 'الدفع نقداً عند الاستلام';

function createEmptyOrderDraft(): OrderDraft {
  return {
    orderNumber: '',
    status: 'DRAFT',
    customerName: 'عميل الهاتف',
    orderType: 'pickup',
    deliveryAddress: '',
    items: [],
    subtotal: 0,
    tax: 0,
    deliveryFee: 0,
    discountAmount: 0,
    total: 0,
    paymentMethod: DEFAULT_PAYMENT_LABEL,
  };
}

function mergeItemModifiersAndNotes(rawModifiers: any, rawInstructions?: string | null): string[] {
  const merged: string[] = [];
  const seen = new Set<string>();
  const normKey = (val: string) =>
    val
      .trim()
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/\s+/g, ' ')
      .toLowerCase();

  if (Array.isArray(rawModifiers)) {
    for (const m of rawModifiers) {
      const label = (typeof m === 'string' ? m : m?.name ? String(m.name) : '').trim();
      if (!label) continue;
      const key = normKey(label);
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(label);
      }
    }
  }

  if (rawInstructions && String(rawInstructions).trim()) {
    for (const part of String(rawInstructions).split(/[،,;؛]+/)) {
      const cleanPart = part.trim();
      if (!cleanPart) continue;
      const key = normKey(cleanPart);
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(cleanPart);
      }
    }
  }

  return merged;
}

function formatPaymentMethod(raw?: string | null): string {
  if (!raw) return DEFAULT_PAYMENT_LABEL;
  const norm = String(raw).trim().toUpperCase();
  if (norm === 'PAY_AT_PICKUP' || norm === 'CASH_ON_DELIVERY' || norm === 'CASH' || norm === 'PAY_ON_DELIVERY') {
    return DEFAULT_PAYMENT_LABEL;
  }
  if (norm === 'CARD' || norm === 'STRIPE' || norm === 'STRIPE_SMS' || norm === 'ONLINE') {
    return 'رابط دفع إلكتروني (SMS)';
  }
  return String(raw);
}

function mapOrderPayloadToDraft(order: any): OrderDraft {
  const rawType = order?.order_type ? String(order.order_type).toLowerCase() : 'pickup';
  const mappedItems: DraftItem[] = Array.isArray(order?.items)
    ? order.items.map((it: any, idx: number) => ({
        id: String(it?.id || `item-${idx}`),
        name: String(it?.name || 'صنف'),
        quantity: Number(it?.quantity ?? it?.qty ?? 1) || 1,
        size: it?.size ? String(it.size) : undefined,
        modifiers: mergeItemModifiersAndNotes(it?.modifiers, it?.special_instructions),
        special_instructions: it?.special_instructions ? String(it.special_instructions) : undefined,
        unit_price: Number(it?.unit_price ?? 0) || 0,
        price: Number(it?.price ?? it?.item_total ?? 0) || 0,
      }))
    : [];
  return {
    orderNumber: order?.order_number || '',
    status: (order?.status as OrderDraft['status']) || 'DRAFT',
    customerName: order?.customer_name || 'عميل الهاتف',
    orderType: rawType,
    deliveryAddress: order?.delivery_address || '',
    items: mappedItems,
    subtotal: Number(order?.subtotal ?? 0) || 0,
    tax: Number(order?.tax ?? order?.tax_amount ?? 0) || 0,
    deliveryFee: Number(order?.delivery_fee ?? 0) || 0,
    discountAmount: Number(order?.discount_amount ?? 0) || 0,
    total: Number(order?.total ?? 0) || 0,
    paymentMethod: formatPaymentMethod(order?.payment_method),
  };
}

// ── Egyptian Restaurant Loanword & Street Phonetic Normalizer ──
function normalizeArabicFoodTranscript(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/\bcombo\b/gi, 'كومبو')
    .replace(/\bdouble\b/gi, 'دبل')
    .replace(/\bspicy\b/gi, 'سبايسي')
    .replace(/\bextra\b/gi, 'إكسترا')
    .replace(/\b(?:barbecue|bbq)\b/gi, 'باربكيو')
    .replace(/\branch\b/gi, 'رانش')
    .replace(/(^|[\s،,.؟!])(و?)(?:[أإا]ستلام|[أإا]ستلم|هستلمه?|هاستلمه?)\s+من\s+الفرح(?=[\s،,.؟!]|$)/g, '$1$2استلام من الفرع')
    .replace(/(^|[\s،,.؟!])(و?)[أإا]ستلم\s+من\s+الفرع(?=[\s،,.؟!]|$)/g, '$1$2استلام من الفرع')
    .replace(/(^|[\s،,.؟!])من\s+الفرح(?=[\s،,.؟!]|$)/g, '$1استلام من الفرع')
    .replace(/(^|[\s،,.؟!])(و?شاورما)\s+لحم[ةه](?=[\s،,.؟!]|$)/g, '$1$2 لحم')
    .replace(/(^|[\s،,.؟!])(و?)فانته(?=[\s،,.؟!]|$)/g, '$1$2فانتا')
    .replace(/(^|[\s،,.؟!])(و?)شوبس(?=[\s،,.؟!]|$)/g, '$1$2شويبس')
    .replace(/(^|[\s،,.؟!])(و?)توميه(?=[\s،,.؟!]|$)/g, '$1$2ثومية')
    .replace(/(^|[\s،,.؟!])(و?)تورين(?=[\s،,.؟!]|$)/g, '$1$2توريل')
    .replace(/(^|[\s،,.؟!])(و?)المشايخ(?=[\s،,.؟!]|$)/g, '$1$2المشاية')
    .replace(/\s+/g, ' ')
    .trim();
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, Array.from(slice));
  }
  return btoa(binary);
}

export default function LivePhoneCallingPage() {
  const { activeVenue: selectedVenue } = useVenue();
  // Call Lifecycle States: 'dialer' | 'ringing' | 'connected' | 'ended'
  const [callState, setCallState] = useState<'dialer' | 'ringing' | 'connected' | 'ended'>('dialer');
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isOnHold, setIsOnHold] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [audioMode, setAudioMode] = useState<'speaker' | 'headset'>('speaker');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [wasInterrupted, setWasInterrupted] = useState(false);
  const [micPermission, setMicPermission] = useState<'prompt' | 'granted' | 'denied'>('prompt');
  const [micLevel, setMicLevel] = useState<number>(0);
  const [currentTime, setCurrentTime] = useState('12:00 PM');
  const [mounted, setMounted] = useState(false);
  const [showKeypad, setShowKeypad] = useState(false);
  const [dialedNumber, setDialedNumber] = useState('');
  const [inputSpeech, setInputSpeech] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeCallId, setActiveCallId] = useState<string | null>(null);
  const turnStartTimeRef = useRef<number>(0);
  const firstChunkReceivedRef = useRef<boolean>(false);
  const [turnLatency, setTurnLatency] = useState<{
    firstChunkMs: number | null;
    totalMs: number | null;
    serverMs: number | null;
    isSub700: boolean;
  } | null>(null);
  const [callerProfile, setCallerProfile] = useState<{
    name: string;
    order_count: number;
    favorite_item: string;
    allergens: string[];
    allergy: string;
    last_address: string;
  } | null>(null);

  // Active Restaurant Venue Context
  const [activeVenue, setActiveVenue] = useState<{
    id: string;
    name: string;
    cuisine_type: string;
    phone: string;
    address: string;
    tax_rate: number;
    currency?: string;
    greeting: string;
    location_id?: string | null;
  }>({
    id: '',
    name: 'المطعم',
    cuisine_type: 'مطعم',
    phone: '',
    address: '',
    tax_rate: 0.14,
    currency: 'EGP',
    greeting: "أهلاً بكم! معكم المساعد الصوتي الذكي من فويس داين، تفضلوا بطلبكم.",
  });

  // Live Order Draft Ticket (Clean initial state without fake 7044)
  const [orderDraft, setOrderDraft] = useState<OrderDraft>(createEmptyOrderDraft);
  const [usingAudioFallback, setUsingAudioFallback] = useState<boolean>(false);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'm-0',
      role: 'assistant',
      content: "أهلاً بكم! معكم المساعد الصوتي الذكي من فويس داين، تفضلوا بطلبكم.",
      timestamp: '16:04',
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const recognitionRef = useRef<any>(null);
  const shouldListenRef = useRef<boolean>(false);
  const isMutedRef = useRef<boolean>(false);
  const isOnHoldRef = useRef<boolean>(false);
  const callStateRef = useRef<string>(callState);
  const isSpeakingRef = useRef<boolean>(false);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const isStartingRef = useRef<boolean>(false);
  const isListeningRef = useRef<boolean>(false);
  // Neural voice playback (backend edge-tts MP3) — tracked so barge-in can cut it instantly
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const unlockedAudioElRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const usingAudioFallbackRef = useRef<boolean>(false);
  const audioModeRef = useRef<'speaker' | 'headset'>('speaker');
  const recentAiUtterancesRef = useRef<Array<{ text: string; timestamp: number }>>([]);
  const speechStartTimeRef = useRef<number>(0);
  const micLevelRef = useRef<number>(0);
  const voiceWsRef = useRef<WebSocket | null>(null);
  const wsExplicitCloseRef = useRef<boolean>(false);
  const wsHasGreetedRef = useRef<boolean>(false);
  const wsRetryCountRef = useRef<number>(0);
  // Single unified serialized playback queue (MP3 chunks + browser fallback) so TWO voices can NEVER overlap
  const audioQueueRef = useRef<Array<{ kind: 'audio' | 'browser'; url?: string; text?: string; turnId?: number }>>([]);
  const playbackEpochRef = useRef<number>(0);
  const isPlayingAudioRef = useRef<boolean>(false);
  const isAiTurnStreamingRef = useRef<boolean>(false);
  const activeTurnIdRef = useRef<number>(0);
  const activeServerTurnRef = useRef<number>(0);
  const interruptedTurnRef = useRef<number>(0);
  const minAcceptedTurnIdRef = useRef<number>(0);
  const lastBargeInSignalRef = useRef<{ turnId: number; at: number }>({ turnId: -1, at: 0 });
  const speakerResumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const interimSilenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastInterimTextRef = useRef<string>('');
  const pendingFinalTranscriptRef = useRef<string>('');
  const isLoadingRef = useRef<boolean>(false);
  const activeCallIdRef = useRef<string | null>(null);
  const activeVenueRef = useRef(activeVenue);
  const isSpeakerOnRef = useRef(isSpeakerOn);
  const dialedNumberRef = useRef<string>(dialedNumber);
  const lastSentTranscriptRef = useRef<{ norm: string; at: number }>({ norm: '', at: 0 });
  const turnReceivedAudioRef = useRef<boolean>(false);
  const turnFallbackSpokenRef = useRef<boolean>(false);
  const lastAiSpeechEndedAtRef = useRef<number>(0);
  const lastWebSpeechResultAtRef = useRef<number>(0);
  const loudMicWithoutResultFramesRef = useRef<number>(0);
  const wsKeepaliveTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const speechStartWatchdogRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const highEnergyFramesRef = useRef<number>(0);
  const webSpeechNetworkErrorsRef = useRef<number>(0);
  const handleSendMessageRef = useRef<(textToSend?: string) => void>(() => {});
  const micStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaVadIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    dialedNumberRef.current = dialedNumber;
  }, [dialedNumber]);

  useEffect(() => {
    audioModeRef.current = audioMode;
  }, [audioMode]);

  useEffect(() => {
    isLoadingRef.current = isLoading;
  }, [isLoading]);

  useEffect(() => {
    activeCallIdRef.current = activeCallId;
  }, [activeCallId]);

  useEffect(() => {
    activeVenueRef.current = activeVenue;
  }, [activeVenue]);

  useEffect(() => {
    isSpeakerOnRef.current = isSpeakerOn;
  }, [isSpeakerOn]);

  const recordAiUtterance = (text?: string) => {
    const clean = (text || '').replace(/[\*\#\_`]/g, '').trim();
    if (!clean) return;
    recentAiUtterancesRef.current.push({ text: clean, timestamp: Date.now() });
    if (recentAiUtterancesRef.current.length > 20) {
      recentAiUtterancesRef.current.shift();
    }
  };

  // In laptop speaker mode, cleanly pause mic capture while AI audio plays so the laptop mic
  // NEVER hears the laptop speaker or self-interrupts the AI's own reply!
  const pauseMicForSpeakerOutput = () => {
    if (audioModeRef.current !== 'speaker') return;
    if (speakerResumeTimerRef.current) {
      clearTimeout(speakerResumeTimerRef.current);
      speakerResumeTimerRef.current = null;
    }
    if (interimSilenceTimerRef.current) {
      clearTimeout(interimSilenceTimerRef.current);
      interimSilenceTimerRef.current = null;
    }
    pendingFinalTranscriptRef.current = '';
    lastInterimTextRef.current = '';
    setInterimTranscript('');

    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.abort();
      } catch {}
      recognitionRef.current = null;
      isStartingRef.current = false;
      isListeningRef.current = false;
      setIsListening(false);
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.ondataavailable = null;
        mediaRecorderRef.current.onstop = null;
        mediaRecorderRef.current.stop();
      } catch {}
      mediaRecorderRef.current = null;
    }
  };

  const scheduleSpeakerMicResume = (delayMs = 450) => {
    if (speakerResumeTimerRef.current) {
      clearTimeout(speakerResumeTimerRef.current);
      speakerResumeTimerRef.current = null;
    }
    const aiStillTalkingInSpeakerMode =
      audioModeRef.current === 'speaker' &&
      (isPlayingAudioRef.current ||
        isSpeakingRef.current ||
        audioQueueRef.current.length > 0 ||
        isAiTurnStreamingRef.current);

    if (
      !aiStillTalkingInSpeakerMode &&
      callStateRef.current === 'connected' &&
      !isMutedRef.current &&
      !isOnHoldRef.current &&
      shouldListenRef.current &&
      !isListeningRef.current &&
      !isStartingRef.current
    ) {
      speakerResumeTimerRef.current = setTimeout(() => {
        speakerResumeTimerRef.current = null;
        const stillBlockedInSpeaker =
          audioModeRef.current === 'speaker' &&
          (isPlayingAudioRef.current ||
            isSpeakingRef.current ||
            audioQueueRef.current.length > 0 ||
            isAiTurnStreamingRef.current);
        if (
          !stillBlockedInSpeaker &&
          callStateRef.current === 'connected' &&
          !isMutedRef.current &&
          !isOnHoldRef.current &&
          shouldListenRef.current &&
          !isListeningRef.current &&
          !isStartingRef.current
        ) {
          if (usingAudioFallbackRef.current) {
            startMediaRecorderFallback();
          } else {
            startContinuousListening();
          }
        }
      }, delayMs);
    }
  };

  // The selected restaurant is the single source of truth for the simulator.
  useEffect(() => {
    if (!selectedVenue) return;
    const prevVenueId = activeVenueRef.current?.id;
    setActiveVenue(selectedVenue);
    // Avoid resetting an active call if the same venue object merely refreshed
    if (prevVenueId === selectedVenue.id && callStateRef.current !== 'dialer') {
      return;
    }
    setDialedNumber(selectedVenue.phone || '');
    if (prevVenueId !== selectedVenue.id) {
      setCallState('dialer');
      setActiveCallId(null);
      setCallerProfile(null);
      setMessages([]);
      setOrderDraft(createEmptyOrderDraft());
    }
  }, [selectedVenue]);

  // Sync status clock on mount
  useEffect(() => {
    setCurrentTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    const clockTimer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }, 10000);

    if (typeof window !== 'undefined') {
      setMounted(true);
    }

    return () => clearInterval(clockTimer);
  }, []);

  // Lookup Caller CRM Profile on Phone Change (Authenticated with Bearer token)
  useEffect(() => {
    const phone = dialedNumber.trim();
    if (!phone) {
      setCallerProfile(null);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const storedToken =
          typeof window !== 'undefined'
            ? localStorage.getItem('token') || localStorage.getItem('auth_token')
            : null;
        const token =
          storedToken && ApiClient.isTokenUsable(storedToken, activeVenue?.id || undefined)
            ? storedToken
            : await ApiClient.ensureDemoToken(activeVenue?.id || undefined);
        if (!token || cancelled) return;

        const res = await fetch(`${getApiBase()}/api/v1/voice/caller-lookup`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            phone,
            restaurant_id: activeVenue?.id || undefined,
          }),
        });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (!cancelled) {
          setCallerProfile(data?.profile || null);
        }
      } catch {
        // Ignore lookup failures while user is still typing digits
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [dialedNumber, activeVenue?.id]);


  // Call timer
  useEffect(() => {
    let timer: any;
    if (callState === 'connected' && !isOnHold) {
      timer = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [callState, isOnHold]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, callState, isLoading, interimTranscript]);

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Web Audio DTMF tone generator for phone dialer
  const playDtmfTone = (freq1: number, freq2: number) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.frequency.value = freq1;
      osc2.frequency.value = freq2;
      gain.gain.value = 0.08;

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start();
      osc2.start();

      setTimeout(() => {
        osc1.stop();
        osc2.stop();
        ctx.close();
      }, 120);
    } catch (e) {
      // AudioContext not allowed or not supported
    }
  };

  const handleKeypadPress = (digit: string) => {
    const dtmfMap: Record<string, [number, number]> = {
      '1': [697, 1209],
      '2': [697, 1336],
      '3': [697, 1477],
      '4': [770, 1209],
      '5': [770, 1336],
      '6': [770, 1477],
      '7': [852, 1209],
      '8': [852, 1336],
      '9': [852, 1477],
      '*': [941, 1209],
      '0': [941, 1336],
      '#': [941, 1477],
    };

    if (dtmfMap[digit]) {
      playDtmfTone(dtmfMap[digit][0], dtmfMap[digit][1]);
    }

    if (callState === 'dialer') {
      setDialedNumber((prev) => (!prev || prev === activeVenue.phone ? digit : prev + digit));
    }
  };

  // Unlock AudioContext + audio playback synchronously inside a user gesture
  // Uses a dedicated silent probe element so its pause() NEVER races with real greeting audio.
  const unlockPlaybackAudio = () => {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
          audioContextRef.current = new AudioCtx();
        }
        if (audioContextRef.current.state === 'suspended') {
          audioContextRef.current.resume().catch(() => {});
        }
      }
      const probe = new Audio('data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA');
      probe.muted = true;
      const p = probe.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          probe.pause();
        }).catch(() => {});
      }
      if (!unlockedAudioElRef.current) {
        const el = new Audio();
        el.preload = 'auto';
        el.setAttribute('playsinline', 'true');
        unlockedAudioElRef.current = el;
      }
      if (window.speechSynthesis) {
        window.speechSynthesis.getVoices();
      }
    } catch {
      // Ignore unlock errors on restricted devices
    }
  };

  // Release the current neural audio playback cleanly while keeping the unlocked element reusable
  const releaseAudio = () => {
    if (audioRef.current) {
      audioRef.current.onplay = null;
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch {}
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
  };

  // Pick a strictly MALE Arabic voice for browser speechSynthesis fallback (never select Hoda/Zariyah/Salma)
  const pickMaleArabicBrowserVoice = (): SpeechSynthesisVoice | null => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;
    const isFemale = (v: SpeechSynthesisVoice) =>
      /hoda|zariyah|salma|laila|amira|mariam|fatima|rana|amina|noura|female|woman/i.test(v.name);
    const isMale = (v: SpeechSynthesisVoice) =>
      !isFemale(v) && /hamed|shakir|naayf|maged|tarik|hamdan|taim|bassel|fahed|laith|male/i.test(v.name);
    return (
      voices.find((v) => v.lang.toLowerCase().startsWith('ar') && /hamed|shakir/i.test(v.name)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('ar') && isMale(v)) ||
      null
    );
  };

  // Stop all agent speech immediately: pending synthesis, neural audio, and browser fallback voice
  const stopSpeaking = (notifyServer = false) => {
    playbackEpochRef.current += 1;
    if (speakerResumeTimerRef.current) {
      clearTimeout(speakerResumeTimerRef.current);
      speakerResumeTimerRef.current = null;
    }
    if (notifyServer) {
      interruptedTurnRef.current = activeServerTurnRef.current;
      minAcceptedTurnIdRef.current = Math.max(minAcceptedTurnIdRef.current, activeServerTurnRef.current);
      isAiTurnStreamingRef.current = false;
      setIsLoading(false);
      isLoadingRef.current = false;
      turnStartTimeRef.current = 0;

      const now = Date.now();
      if (
        voiceWsRef.current?.readyState === WebSocket.OPEN &&
        (lastBargeInSignalRef.current.turnId !== activeServerTurnRef.current ||
          now - lastBargeInSignalRef.current.at > 400)
      ) {
        try {
          voiceWsRef.current.send(JSON.stringify({ type: 'barge_in' }));
          lastBargeInSignalRef.current = { turnId: activeServerTurnRef.current, at: now };
        } catch (e) {}
      }
    }
    if (audioQueueRef.current.length > 0) {
      audioQueueRef.current.forEach((item) => {
        if (item.url) URL.revokeObjectURL(item.url);
      });
      audioQueueRef.current = [];
    }
    isPlayingAudioRef.current = false;
    ttsAbortRef.current?.abort();
    ttsAbortRef.current = null;
    releaseAudio();
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    isSpeakingRef.current = false;

    if (notifyServer) {
      // Immediately ensure caller listening stays armed after an explicit interrupt
      scheduleSpeakerMicResume(60);
    } else {
      scheduleSpeakerMicResume(150);
    }
  };

  // Play one browser-TTS item strictly inside the single serialized playback channel
  const playBrowserItemSerialized = (text: string, epoch: number, onComplete: () => void) => {
    if (typeof window === 'undefined' || !window.speechSynthesis || !isSpeakerOnRef.current) {
      onComplete();
      return;
    }
    // Guarantee zero overlap with any HTMLAudioElement
    releaseAudio();
    window.speechSynthesis.cancel();

    const maleVoice = pickMaleArabicBrowserVoice();
    // If the OS only has a female Arabic voice (e.g. Microsoft Hoda), do not let a female voice speak!
    if (!maleVoice) {
      console.warn('No male Arabic browser voice available; skipping female browser fallback.');
      onComplete();
      return;
    }

    try {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = maleVoice;
      utterance.lang = maleVoice.lang || 'ar-SA';
      utterance.rate = 1.1;
      utterance.pitch = 0.96;

      let finished = false;
      const finishOnce = () => {
        if (finished) return;
        finished = true;
        if (playbackEpochRef.current !== epoch) return;
        recordAiUtterance(text);
        onComplete();
      };

      utterance.onstart = () => {
        if (playbackEpochRef.current !== epoch) return;
        setIsSpeaking(true);
        isSpeakingRef.current = true;
        speechStartTimeRef.current = Date.now();
      };
      utterance.onend = finishOnce;
      utterance.onerror = finishOnce;

      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn('Speech synthesis error:', e);
      onComplete();
    }
  };

  const playNextAudioInQueue = () => {
    if (isPlayingAudioRef.current) return;
    while (audioQueueRef.current.length > 0) {
      const candidate = audioQueueRef.current[0];
      if (
        candidate.turnId &&
        (candidate.turnId <= interruptedTurnRef.current || candidate.turnId <= minAcceptedTurnIdRef.current)
      ) {
        const dropped = audioQueueRef.current.shift();
        if (dropped?.url) URL.revokeObjectURL(dropped.url);
        continue;
      }
      break;
    }
    const nextItem = audioQueueRef.current.shift();
    if (!nextItem) {
      lastAiSpeechEndedAtRef.current = Date.now();
      setIsSpeaking(false);
      isSpeakingRef.current = false;
      // Wait 480ms acoustic reverb cooldown in speaker mode before re-opening the laptop mic
      scheduleSpeakerMicResume(audioModeRef.current === 'speaker' ? 480 : 120);
      return;
    }

    if (speakerResumeTimerRef.current) {
      clearTimeout(speakerResumeTimerRef.current);
      speakerResumeTimerRef.current = null;
    }

    // In laptop speaker mode, pause mic capture BEFORE emitting audio so the speaker NEVER feeds back into the mic
    if (audioModeRef.current === 'speaker') {
      pauseMicForSpeakerOutput();
    }

    const currentEpoch = playbackEpochRef.current;
    isPlayingAudioRef.current = true;
    setIsSpeaking(true);
    isSpeakingRef.current = true;
    speechStartTimeRef.current = Date.now();
    recordAiUtterance(nextItem.text);

    const advanceQueue = () => {
      if (playbackEpochRef.current !== currentEpoch) return;
      isPlayingAudioRef.current = false;
      playNextAudioInQueue();
    };

    if (nextItem.kind === 'browser') {
      const cleanClause = (nextItem.text || '').replace(/[\*\#\_`]/g, '').trim();
      if (!cleanClause) {
        advanceQueue();
        return;
      }
      playBrowserItemSerialized(cleanClause, currentEpoch, advanceQueue);
      return;
    }

    // Guarantee browser speechSynthesis is completely silent before playing neural male MP3
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }

    const audioUrl = nextItem.url!;
    const audio = unlockedAudioElRef.current || new Audio();
    unlockedAudioElRef.current = audio;
    audio.muted = false;
    audio.preload = 'auto';
    audio.src = audioUrl;
    audioRef.current = audio;
    audioUrlRef.current = audioUrl;

    let done = false;
    const onFinish = () => {
      if (done) return;
      done = true;
      recordAiUtterance(nextItem.text);
      URL.revokeObjectURL(audioUrl);
      if (audioRef.current === audio) {
        audio.onended = null;
        audio.onerror = null;
        audioRef.current = null;
        audioUrlRef.current = null;
      }
      advanceQueue();
    };

    audio.onended = onFinish;
    audio.onerror = onFinish;
    audio.play().catch((playErr: any) => {
      if (playbackEpochRef.current !== currentEpoch) {
        URL.revokeObjectURL(audioUrl);
        return;
      }
      // Never spawn a second overlapping voice on AbortError (interrupted/replaced playback)
      if (playErr?.name === 'AbortError') {
        onFinish();
        return;
      }
      console.warn('Audio element play rejected:', playErr);
      if (done) return;
      done = true;
      URL.revokeObjectURL(audioUrl);
      if (audioRef.current === audio) {
        audio.onended = null;
        audio.onerror = null;
        audioRef.current = null;
        audioUrlRef.current = null;
      }
      // Strictly serialized in-place male browser fallback (NEVER parallel with next MP3 chunk!)
      const fallbackText = (nextItem.text || '').replace(/[\*\#\_`]/g, '').trim();
      if (fallbackText && isSpeakerOnRef.current) {
        playBrowserItemSerialized(fallbackText, currentEpoch, advanceQueue);
      } else {
        advanceQueue();
      }
    });
  };

  const enqueueBase64Audio = (b64Data: string, text?: string, turnId?: number) => {
    try {
      recordAiUtterance(text);
      const binaryStr = atob(b64Data);
      const bytes = new Uint8Array(binaryStr.length);
      for (let i = 0; i < binaryStr.length; i++) {
        bytes[i] = binaryStr.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: 'audio/mpeg' });
      const url = URL.createObjectURL(blob);
      audioQueueRef.current.push({ kind: 'audio', url, text, turnId });
      playNextAudioInQueue();
    } catch (e) {
      console.warn('Failed to enqueue base64 audio chunk:', e);
    }
  };

  useEffect(() => {
    // Spacebar quick-interrupt shortcut during active call (instant barge-in even in laptop speaker mode)
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      const tag = (document.activeElement?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;
      if (callStateRef.current === 'connected' && (isSpeakingRef.current || isAiTurnStreamingRef.current)) {
        e.preventDefault();
        shouldListenRef.current = true;
        stopSpeaking(true);
        setWasInterrupted(true);
        setTimeout(() => setWasInterrupted(false), 2500);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    // Keep the Voice WebSocket alive during long active calls (listening/thinking/ordering)
    if (callState === 'connected') {
      if (wsKeepaliveTimerRef.current) clearInterval(wsKeepaliveTimerRef.current);
      wsKeepaliveTimerRef.current = setInterval(() => {
        if (
          callStateRef.current === 'connected' &&
          voiceWsRef.current?.readyState === WebSocket.OPEN
        ) {
          try {
            voiceWsRef.current.send(JSON.stringify({ type: 'keepalive' }));
          } catch {}
        }
      }, 15000);
    } else if (wsKeepaliveTimerRef.current) {
      clearInterval(wsKeepaliveTimerRef.current);
      wsKeepaliveTimerRef.current = null;
    }
    return () => {
      if (wsKeepaliveTimerRef.current) {
        clearInterval(wsKeepaliveTimerRef.current);
        wsKeepaliveTimerRef.current = null;
      }
    };
  }, [callState]);

  useEffect(() => {
    // Never leave audio playing, MediaRecorder active, or object URLs leaked after leaving the page
    return () => {
      if (wsKeepaliveTimerRef.current) {
        clearInterval(wsKeepaliveTimerRef.current);
        wsKeepaliveTimerRef.current = null;
      }
      if (speechStartWatchdogRef.current) {
        clearTimeout(speechStartWatchdogRef.current);
        speechStartWatchdogRef.current = null;
      }
      if (speakerResumeTimerRef.current) {
        clearTimeout(speakerResumeTimerRef.current);
        speakerResumeTimerRef.current = null;
      }
      if (mediaVadIntervalRef.current) {
        clearInterval(mediaVadIntervalRef.current);
        mediaVadIntervalRef.current = null;
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.ondataavailable = null;
          mediaRecorderRef.current.onstop = null;
          mediaRecorderRef.current.stop();
        } catch (e) {}
        mediaRecorderRef.current = null;
      }
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((t) => t.stop());
        micStreamRef.current = null;
      }
      ttsAbortRef.current?.abort();
      releaseAudio();
    };
  }, []);

  // Enqueue browser fallback into the SAME single serialized queue so two voices can never overlap
  const speakWithBrowserVoice = (cleanText: string, turnId?: number) => {
    if (typeof window === 'undefined' || !window.speechSynthesis || !isSpeakerOnRef.current) return;
    const trimmed = (cleanText || '').replace(/[\*\#\_`]/g, '').trim();
    if (!trimmed) return;

    recordAiUtterance(trimmed);
    audioQueueRef.current.push({ kind: 'browser', text: trimmed, turnId });
    playNextAudioInQueue();
  };

  // Speak an agent reply with the customer-service male neural voice (via the single serialized queue)
  const speakText = async (text: string) => {
    if (!isSpeakerOnRef.current || typeof window === 'undefined') return;
    stopSpeaking();

    const cleanText = text.replace(/[\*\#\_`]/g, '').trim();
    if (!cleanText) return;

    recordAiUtterance(cleanText);

    const controller = new AbortController();
    ttsAbortRef.current = controller;
    try {
      const blob = await ApiClient.synthesizeSpeech(cleanText, controller.signal);
      if (controller.signal.aborted) return;
      const url = URL.createObjectURL(blob);
      audioQueueRef.current.push({ kind: 'audio', url, text: cleanText });
      playNextAudioInQueue();
    } catch (e) {
      if (controller.signal.aborted) return;
      console.warn('Neural voice unavailable, using serialized male browser voice fallback:', e);
      speakWithBrowserVoice(cleanText);
    } finally {
      if (ttsAbortRef.current === controller) ttsAbortRef.current = null;
    }
  };

  const handleWsVoiceMessage = (data: any) => {
    const msgType = data.type;
    const msgTurnId = typeof data.turn_id === 'number' ? data.turn_id : 0;

    if (msgTurnId > activeServerTurnRef.current) {
      activeServerTurnRef.current = msgTurnId;
      activeTurnIdRef.current = msgTurnId;
      turnReceivedAudioRef.current = false;
      turnFallbackSpokenRef.current = false;
    }

    // Drop stale audio/text/tool frames from an interrupted or superseded turn
    const isInterruptibleFrame =
      msgType === 'audio_chunk' ||
      msgType === 'tts_fallback' ||
      msgType === 'text_delta' ||
      msgType === 'text_done' ||
      msgType === 'tool_start' ||
      msgType === 'tool_result';
    if (
      isInterruptibleFrame &&
      msgTurnId > 0 &&
      (msgTurnId <= interruptedTurnRef.current || msgTurnId <= minAcceptedTurnIdRef.current)
    ) {
      return;
    }

    if (msgType === 'greeting') {
      wsHasGreetedRef.current = true;
      wsRetryCountRef.current = 0;
      if (data.call_id) {
        setActiveCallId(data.call_id);
        activeCallIdRef.current = data.call_id;
      }
      if (data.caller_context || data.profile) {
        setCallerProfile(data.caller_context || data.profile);
      }
      const greetText = data.content || activeVenueRef.current.greeting;
      recordAiUtterance(greetText);
      isAiTurnStreamingRef.current = false;
      setMessages([
        {
          id: 'm-greeting',
          role: 'assistant',
          content: greetText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      if (data.order) {
        setOrderDraft(mapOrderPayloadToDraft(data.order));
      }
      if (isSpeakerOnRef.current) {
        stopSpeaking(false);
        if (data.audio) {
          enqueueBase64Audio(data.audio, greetText);
        } else {
          speakText(greetText);
        }
      }
    } else if (msgType === 'transcription') {
      const transcribedText = normalizeArabicFoodTranscript(String(data.text || '').trim());
      if (transcribedText) {
        lastSentTranscriptRef.current = { norm: normalizeVoiceText(transcribedText), at: Date.now() };
        setMessages((prev) => [
          ...prev,
          {
            id: 'usr-audio-' + Date.now(),
            role: 'customer',
            content: transcribedText,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      }
    } else if (msgType === 'text_delta') {
      if (msgTurnId > 0 && msgTurnId <= interruptedTurnRef.current) {
        return;
      }
      isAiTurnStreamingRef.current = true;
      if (!firstChunkReceivedRef.current && turnStartTimeRef.current > 0) {
        const firstChunkElapsed = Math.round(window.performance.now() - turnStartTimeRef.current);
        firstChunkReceivedRef.current = true;
        setTurnLatency((prev) => ({
          firstChunkMs: firstChunkElapsed,
          totalMs: prev?.totalMs ?? null,
          serverMs: prev?.serverMs ?? null,
          isSub700: firstChunkElapsed < 700,
        }));
      }
      setMessages((prev) => {
        const streamIdx = prev.findIndex((m) => m.id === 'streaming-bot');
        if (streamIdx >= 0) {
          const updated = [...prev];
          updated[streamIdx] = {
            ...updated[streamIdx],
            content: updated[streamIdx].content + (data.content || ''),
          };
          return updated;
        }
        return [
          ...prev,
          {
            id: 'streaming-bot',
            role: 'assistant',
            content: data.content || '',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ];
      });
    } else if (msgType === 'audio_chunk') {
      if (msgTurnId > 0 && msgTurnId <= interruptedTurnRef.current) {
        return;
      }
      if (!firstChunkReceivedRef.current && turnStartTimeRef.current > 0) {
        const firstChunkElapsed = Math.round(window.performance.now() - turnStartTimeRef.current);
        firstChunkReceivedRef.current = true;
        setTurnLatency((prev) => ({
          firstChunkMs: firstChunkElapsed,
          totalMs: prev?.totalMs ?? null,
          serverMs: prev?.serverMs ?? null,
          isSub700: firstChunkElapsed < 700,
        }));
      }
      if (data.data && isSpeakerOnRef.current) {
        turnReceivedAudioRef.current = true;
        enqueueBase64Audio(data.data, data.text, msgTurnId);
      }
    } else if (msgType === 'tts_fallback') {
      if (msgTurnId > 0 && msgTurnId <= interruptedTurnRef.current) {
        return;
      }
      const fbText = String(data.text || '').replace(/[\*\#\_`]/g, '').trim();
      if (fbText && isSpeakerOnRef.current) {
        turnFallbackSpokenRef.current = true;
        speakWithBrowserVoice(fbText, msgTurnId);
      }
    } else if (msgType === 'tool_start') {
      if (!firstChunkReceivedRef.current && turnStartTimeRef.current > 0) {
        const firstChunkElapsed = Math.round(window.performance.now() - turnStartTimeRef.current);
        firstChunkReceivedRef.current = true;
        setTurnLatency((prev) => ({
          firstChunkMs: firstChunkElapsed,
          totalMs: prev?.totalMs ?? null,
          serverMs: prev?.serverMs ?? null,
          isSub700: firstChunkElapsed < 700,
        }));
      }
      setMessages((prev) => [
        ...prev,
        {
          id: 'tc-' + Date.now() + Math.random(),
          role: 'tool',
          tool_name: data.name,
          content: `Executed: ${data.name}(${JSON.stringify(data.args || {})})`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } else if (msgType === 'tool_result') {
      // Tool executed
    } else if (msgType === 'order_update') {
      if (data.order) {
        setOrderDraft(mapOrderPayloadToDraft(data.order));
      }
    } else if (msgType === 'text_done') {
      isAiTurnStreamingRef.current = false;
      setIsLoading(false);
      isLoadingRef.current = false;
      recordAiUtterance(data.content);
      if (turnStartTimeRef.current > 0) {
        const totalElapsed = Math.round(window.performance.now() - turnStartTimeRef.current);
        setTurnLatency((prev) => ({
          firstChunkMs: prev?.firstChunkMs ?? totalElapsed,
          totalMs: totalElapsed,
          serverMs: data.latency_ms || null,
          isSub700: (prev?.firstChunkMs ?? totalElapsed) < 700,
        }));
        turnStartTimeRef.current = 0;
      }
      setMessages((prev) => {
        const idx = prev.findIndex((m) => m.id === 'streaming-bot');
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = {
            ...updated[idx],
            id: 'bot-' + Date.now(),
            content: data.content || updated[idx].content,
            latency_ms: data.latency_ms,
          };
          return updated;
        }
        return [
          ...prev,
          {
            id: 'bot-' + Date.now(),
            role: 'assistant',
            content: data.content,
            latency_ms: data.latency_ms,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ];
      });
      if (data.order) {
        setOrderDraft(mapOrderPayloadToDraft(data.order));
      }
      // Guarantee spoken reply even if upstream neural TTS failed and emitted 0 audio_chunks
      const finalReplyText = String(data.content || '').replace(/[\*\#\_`]/g, '').trim();
      if (
        finalReplyText &&
        isSpeakerOnRef.current &&
        !turnReceivedAudioRef.current &&
        !turnFallbackSpokenRef.current &&
        !(msgTurnId > 0 && msgTurnId <= interruptedTurnRef.current)
      ) {
        turnFallbackSpokenRef.current = true;
        speakWithBrowserVoice(finalReplyText, msgTurnId);
      }
      // Ensure listening resumes once all queued audio finishes playing
      scheduleSpeakerMicResume(audioModeRef.current === 'speaker' ? 480 : 120);
    } else if (msgType === 'barge_in_ack') {
      // Only clear streaming/loading if no brand-new turn was just dispatched
      if (!turnStartTimeRef.current) {
        isAiTurnStreamingRef.current = false;
        setIsLoading(false);
        isLoadingRef.current = false;
      }
      setIsSpeaking(false);
      isSpeakingRef.current = false;
      setWasInterrupted(true);
      setTimeout(() => setWasInterrupted(false), 2000);
    } else if (msgType === 'call_ended') {
      if (callStateRef.current === 'connected') {
        wsExplicitCloseRef.current = true;
        handleEndCall();
      }
    } else if (msgType === 'error') {
      isAiTurnStreamingRef.current = false;
      setIsLoading(false);
      isLoadingRef.current = false;
      const errText = String(data.message || data.content || '');
      if (errText && !/auth|token|forged/i.test(errText)) {
        setMessages((prev) => [
          ...prev,
          {
            id: 'bot-err-' + Date.now(),
            role: 'assistant',
            content: 'عذراً، حدث خلل مؤقت في معالجة الرد. يرجى المحاولة مرة أخرى.',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        scheduleSpeakerMicResume(220);
      }
    }
  };

  // Connect (or reconnect) the streaming Voice WebSocket with automatic token recovery
  const connectVoiceWebSocket = async (tokenOverride?: string) => {
    if (callStateRef.current !== 'connected') return;

    const curVenue = activeVenueRef.current;
    const validToken =
      tokenOverride || (await ApiClient.ensureDemoToken(curVenue.id || undefined).catch(() => null));
    if (!validToken || callStateRef.current !== 'connected') {
      if (!wsHasGreetedRef.current) {
        const greeting =
          curVenue.greeting ||
          `أهلاً وسهلاً بحضرتك في ${curVenue.name || 'مطعمنا'}! أنا المساعد الذكي الصوتي لـ VoiceDine، تؤمر بإيه النهاردة؟`;
        setMessages([
          {
            id: 'm-' + Date.now(),
            role: 'assistant',
            content: greeting,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        if (isSpeakerOnRef.current) {
          speakText(greeting);
        }
      }
      return;
    }

    if (voiceWsRef.current) {
      wsExplicitCloseRef.current = true;
      try {
        voiceWsRef.current.close();
      } catch (e) {}
      voiceWsRef.current = null;
    }

    wsExplicitCloseRef.current = false;
    const resumeId = wsHasGreetedRef.current ? activeCallIdRef.current || undefined : undefined;
    const callerPhone = dialedNumberRef.current.trim();
    const wsParams = new URLSearchParams();
    if (validToken) wsParams.set('token', validToken);
    if (curVenue.id) wsParams.set('restaurant_id', curVenue.id);
    if (curVenue.location_id) wsParams.set('location_id', curVenue.location_id);
    if (resumeId) wsParams.set('call_id', resumeId);
    const wsQuery =
      wsParams.toString() + (callerPhone ? `&caller_phone=${encodeURIComponent(callerPhone)}` : '');
    const ws = new WebSocket(`${getWsBase()}/api/v1/voice/ws?${wsQuery}`);
    voiceWsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        handleWsVoiceMessage(data);
      } catch (e) {
        console.warn('WS voice message parse error:', e);
      }
    };

    ws.onerror = (err) => {
      console.warn('Voice WebSocket error:', err);
      isAiTurnStreamingRef.current = false;
      setIsLoading(false);
      isLoadingRef.current = false;
    };

    ws.onclose = async (event) => {
      if (voiceWsRef.current !== ws) return;
      voiceWsRef.current = null;
      isAiTurnStreamingRef.current = false;
      setIsLoading(false);
      isLoadingRef.current = false;

      if (wsExplicitCloseRef.current || callStateRef.current !== 'connected') {
        return;
      }

      if (wsRetryCountRef.current < 2) {
        wsRetryCountRef.current += 1;
        const shouldForceRefresh = event.code === 1008 || !wsHasGreetedRef.current;
        try {
          const refreshed = await ApiClient.ensureDemoToken(
            activeVenueRef.current.id || undefined,
            shouldForceRefresh
          );
          if (refreshed && callStateRef.current === 'connected') {
            await connectVoiceWebSocket(refreshed);
            return;
          }
        } catch (e) {
          console.warn('WS token refresh reconnect failed:', e);
        }
      }

      if (!wsHasGreetedRef.current) {
        const greeting =
          activeVenueRef.current.greeting ||
          `أهلاً وسهلاً بحضرتك في ${activeVenueRef.current.name || 'مطعمنا'}! أنا المساعد الذكي الصوتي لـ VoiceDine، تؤمر بإيه النهاردة؟`;
        setMessages([
          {
            id: 'm-' + Date.now(),
            role: 'assistant',
            content: greeting,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        if (isSpeakerOnRef.current) {
          speakText(greeting);
        }
      }
    };
  };

  // Start outgoing call flow
  const handleStartCall = () => {
    // Synchronously unlock audio playback & start mic permission inside the direct click gesture
    unlockPlaybackAudio();
    initMicrophoneStream().catch(() => {});

    setCallState('ringing');
    callStateRef.current = 'ringing';
    setCallDuration(0);
    setWasInterrupted(false);
    minAcceptedTurnIdRef.current = 0;
    interruptedTurnRef.current = 0;
    activeTurnIdRef.current = 0;
    activeServerTurnRef.current = 0;
    lastBargeInSignalRef.current = { turnId: -1, at: 0 };
    isAiTurnStreamingRef.current = false;
    wsExplicitCloseRef.current = false;
    wsHasGreetedRef.current = false;
    wsRetryCountRef.current = 0;
    lastSentTranscriptRef.current = { norm: '', at: 0 };
    pendingFinalTranscriptRef.current = '';
    usingAudioFallbackRef.current = false;
    setUsingAudioFallback(false);
    webSpeechNetworkErrorsRef.current = 0;

    // Ringing sound simulation
    try {
      playDtmfTone(440, 480);
    } catch (e) {}

    // Pre-fetch valid demo token during ring tone
    const venueId = activeVenueRef.current.id || undefined;
    const tokenPromise = ApiClient.ensureDemoToken(venueId).catch(() => null);

    setTimeout(async () => {
      if (callStateRef.current === 'ended' || callStateRef.current === 'dialer') return;
      setCallState('connected');
      callStateRef.current = 'connected';
      shouldListenRef.current = true;
      // Arm microphone listening immediately as soon as the call connects
      startContinuousListening();

      try {
        const freshToken = await tokenPromise;
        await connectVoiceWebSocket(freshToken || undefined);
      } catch (err) {
        console.warn('Failed to initialize voice WebSocket:', err);
      }
    }, 650);
  };

  // End call
  const handleEndCall = () => {
    setCallState('ended');
    callStateRef.current = 'ended';
    shouldListenRef.current = false;
    isAiTurnStreamingRef.current = false;
    wsExplicitCloseRef.current = true;
    wsHasGreetedRef.current = false;
    wsRetryCountRef.current = 0;
    setIsOnHold(false);
    setIsLoading(false);
    isLoadingRef.current = false;
    stopSpeaking();
    stopListening();
    if (voiceWsRef.current) {
      try {
        if (voiceWsRef.current.readyState === WebSocket.OPEN) {
          voiceWsRef.current.send(JSON.stringify({ type: 'end_call' }));
        }
        voiceWsRef.current.close();
      } catch (e) {}
      voiceWsRef.current = null;
    }
    setIsListening(false);
    setInterimTranscript('');
  };

  // 1-Click complete session reset (Feature 23)
  const handleResetSession = () => {
    isAiTurnStreamingRef.current = false;
    activeTurnIdRef.current = 0;
    activeServerTurnRef.current = 0;
    interruptedTurnRef.current = 0;
    minAcceptedTurnIdRef.current = 0;
    lastBargeInSignalRef.current = { turnId: -1, at: 0 };
    wsExplicitCloseRef.current = true;
    wsHasGreetedRef.current = false;
    wsRetryCountRef.current = 0;
    recentAiUtterancesRef.current = [];
    lastSentTranscriptRef.current = { norm: '', at: 0 };
    pendingFinalTranscriptRef.current = '';
    stopSpeaking(false);
    stopListening();
    if (voiceWsRef.current) {
      try {
        voiceWsRef.current.close();
      } catch (e) {}
      voiceWsRef.current = null;
    }
    setCallState('dialer');
    callStateRef.current = 'dialer';
    setActiveCallId(null);
    activeCallIdRef.current = null;
    setCallDuration(0);
    setTurnLatency(null);
    turnStartTimeRef.current = 0;
    firstChunkReceivedRef.current = false;
    setInputSpeech('');
    setIsLoading(false);
    isLoadingRef.current = false;
    setWasInterrupted(false);
    setCallerProfile(null);

    setMessages([
      {
        id: 'm-0',
        role: 'assistant',
        content:
          activeVenue.greeting ||
          `أهلاً بكم في ${activeVenue.name || 'مطعمنا'}! معكم المساعد الصوتي الذكي من فويس داين، تفضلوا بطلبكم.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);

    setOrderDraft(createEmptyOrderDraft());
  };

  // Redial
  const handleRedial = () => {
    setCallState('dialer');
    callStateRef.current = 'dialer';
    setDialedNumber(activeVenue.phone || '050-2345678');
  };

  // Send message to AI (Backend REST / WebSocket with tool execution)
  const handleSendMessage = async (textToSend?: string) => {
    const rawText = (textToSend !== undefined ? textToSend : inputSpeech).trim();
    const text = normalizeArabicFoodTranscript(rawText);
    if (!text) return;

    // If caller speaks or sends a fresh message while a previous AI turn is still thinking/speaking,
    // immediately supersede/interrupt the previous turn instead of silently dropping the caller's message.
    if (isLoadingRef.current || isSpeakingRef.current || isAiTurnStreamingRef.current) {
      stopSpeaking(true);
    }

    if (callStateRef.current !== 'connected') {
      setCallState('connected');
      callStateRef.current = 'connected';
    }

    // Record sent transcript for duplicate SpeechRecognition suppression
    lastSentTranscriptRef.current = { norm: normalizeVoiceText(text), at: Date.now() };

    // Immediately suppress any remaining chunks from prior turn before starting the new turn
    interruptedTurnRef.current = activeServerTurnRef.current;
    if (activeServerTurnRef.current > minAcceptedTurnIdRef.current) {
      minAcceptedTurnIdRef.current = activeServerTurnRef.current;
    }
    isAiTurnStreamingRef.current = false;
    stopSpeaking(false);

    // Record precise client-side turn start timestamp (Feature 21)
    const sendTime = window.performance.now();
    turnStartTimeRef.current = sendTime;
    firstChunkReceivedRef.current = false;
    turnReceivedAudioRef.current = false;
    turnFallbackSpokenRef.current = false;

    const userMsg: Message = {
      id: 'usr-' + Date.now(),
      role: 'customer',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputSpeech('');
    setIsLoading(true);
    isLoadingRef.current = true;

    // If streaming WebSocket is open, stream immediately!
    if (voiceWsRef.current && voiceWsRef.current.readyState === WebSocket.OPEN) {
      try {
        isAiTurnStreamingRef.current = true;
        voiceWsRef.current.send(JSON.stringify({ type: 'text', content: text }));
        return;
      } catch (err) {
        isAiTurnStreamingRef.current = false;
        if (interimSilenceTimerRef.current) {
          clearTimeout(interimSilenceTimerRef.current);
          interimSilenceTimerRef.current = null;
        }
        lastInterimTextRef.current = '';
        console.warn('WS send failed, falling back to REST:', err);
      }
    }

    try {
      const curVenue = activeVenueRef.current;
      await ApiClient.ensureDemoToken(curVenue.id || undefined).catch(() => null);
      const res = await ApiClient.voiceChat({
        message: text,
        call_id: activeCallIdRef.current || undefined,
        restaurant_id: curVenue.id || undefined,
        location_id: curVenue.location_id || undefined,
        caller_phone: dialedNumber || undefined,
      });

      const elapsed = Math.round(window.performance.now() - sendTime);
      setTurnLatency({
        firstChunkMs: elapsed,
        totalMs: elapsed,
        serverMs: res.latency_ms,
        isSub700: elapsed < 700,
      });
      turnStartTimeRef.current = 0;

      if (res.call_id) {
        setActiveCallId(res.call_id);
        activeCallIdRef.current = res.call_id;
      }
      if (res.caller_context) {
        setCallerProfile(res.caller_context);
      }

      // Append any tool calls that were executed
      if (res.tool_calls && res.tool_calls.length > 0) {
        res.tool_calls.forEach((tc) => {
          const toolMsg: Message = {
            id: 'tc-' + Math.random(),
            role: 'tool',
            tool_name: tc.name,
            content: `Executed: ${tc.name}(${JSON.stringify(tc.args || {})})`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          };
          setMessages((prev) => [...prev, toolMsg]);
        });
      }

      // Append assistant reply
      const botMsg: Message = {
        id: 'bot-' + Date.now(),
        role: 'assistant',
        content: res.response,
        latency_ms: elapsed,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, botMsg]);
      speakText(res.response);

      // Sync active venue id if backend resolved a venue
      if (res.restaurant_id && (!curVenue.id || curVenue.id !== res.restaurant_id)) {
        setActiveVenue((prev) => ({
          ...prev,
          id: res.restaurant_id,
          name: res.restaurant_name || prev.name,
        }));
      }

      // Update POS Ticket if order data returned
      if (res.order) {
        setOrderDraft(mapOrderPayloadToDraft(res.order));
      }
    } catch (err: any) {
      turnStartTimeRef.current = 0;
      const errDetail = err instanceof Error ? err.message : '';
      console.error('Voice chat fallback failed:', err);
      const errMsg: Message = {
        id: 'bot-err-' + Date.now(),
        role: 'assistant',
        content: `عذراً، حدث خلل مؤقت في معالجة الرد${errDetail ? ` (${errDetail})` : ''}. يرجى المحاولة مرة أخرى.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errMsg]);
      scheduleSpeakerMicResume(220);
    } finally {
      setIsLoading(false);
      isLoadingRef.current = false;
    }
  };

  handleSendMessageRef.current = handleSendMessage;

  // ── Real Web Audio Stream & Microphone Level Meter ──
  const initMicrophoneStream = async (): Promise<boolean> => {
    if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return false;
    }
    try {
      let stream = micStreamRef.current;
      if (!stream || !stream.active) {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        micStreamRef.current = stream;
      }
      setMicPermission('granted');

      // Setup Web Audio Analyser for REAL mic equalizer and voice detection
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
          audioContextRef.current = new AudioCtx();
        }
        if (audioContextRef.current.state === 'suspended') {
          await audioContextRef.current.resume();
        }
        if (!analyserRef.current) {
          const ctx = audioContextRef.current;
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          analyserRef.current = analyser;
        }

        if (animFrameRef.current) {
          cancelAnimationFrame(animFrameRef.current);
        }

        const analyser = analyserRef.current;
        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const updateVolume = () => {
          if (analyserRef.current) {
            analyserRef.current.getByteFrequencyData(dataArray);
            let sum = 0;
            for (let i = 0; i < dataArray.length; i++) {
              sum += dataArray[i];
            }
            const avg = sum / dataArray.length;
            const level = Math.min(100, Math.round((avg / 128) * 100));
            setMicLevel(level);
            micLevelRef.current = level;

            // In headset mode (no speaker bleed into mic), raw voice energy can trigger ultra-fast barge-in.
            // In speaker mode, speech-verified non-echo barge-in in recognition.onresult handles interruption
            // so the AI's own speaker output NEVER interrupts itself.
            const aiCurrentlySpeaking =
              isSpeakingRef.current ||
              isPlayingAudioRef.current ||
              (typeof window !== 'undefined' && !!window.speechSynthesis?.speaking);
            // Detect silent/deaf Web Speech API: if user is clearly talking into the mic (level >= 14)
            // for ~2.5s while Web Speech API returns zero results, switch automatically to Groq Whisper!
            if (
              callStateRef.current === 'connected' &&
              !isMutedRef.current &&
              !isOnHoldRef.current &&
              shouldListenRef.current &&
              !usingAudioFallbackRef.current &&
              !aiCurrentlySpeaking &&
              level >= 14 &&
              Date.now() - lastWebSpeechResultAtRef.current > 3000
            ) {
              loudMicWithoutResultFramesRef.current += 1;
              if (loudMicWithoutResultFramesRef.current >= 140) {
                loudMicWithoutResultFramesRef.current = 0;
                console.warn('[STT Watchdog] Mic is hearing speech but Web Speech API returned no results; switching to Groq Whisper MediaRecorder.');
                try {
                  if (recognitionRef.current) {
                    recognitionRef.current.onend = null;
                    recognitionRef.current.onerror = null;
                    recognitionRef.current.onresult = null;
                    recognitionRef.current.abort();
                    recognitionRef.current = null;
                  }
                } catch {}
                isStartingRef.current = false;
                isListeningRef.current = false;
                startMediaRecorderFallback();
              }
            } else if (level < 8 || aiCurrentlySpeaking) {
              loudMicWithoutResultFramesRef.current = Math.max(0, loudMicWithoutResultFramesRef.current - 2);
            }

            if (
              audioModeRef.current === 'headset' &&
              callStateRef.current === 'connected' &&
              !isMutedRef.current &&
              !isOnHoldRef.current &&
              aiCurrentlySpeaking &&
              Date.now() - speechStartTimeRef.current > 500 &&
              level >= 20
            ) {
              highEnergyFramesRef.current += 1;
              if (highEnergyFramesRef.current >= 6) {
                highEnergyFramesRef.current = 0;
                stopSpeaking(true);
                setWasInterrupted(true);
                setTimeout(() => setWasInterrupted(false), 2500);
              }
            } else {
              highEnergyFramesRef.current = 0;
            }
          }
          animFrameRef.current = requestAnimationFrame(updateVolume);
        };
        updateVolume();
      }
      return true;
    } catch (err: any) {
      console.warn('Microphone permission or stream error:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setMicPermission('denied');
      }
      return false;
    }
  };

  // ── Non-Chromium MediaRecorder + WebAudio RMS VAD Utterance Capture Fallback (Audit P2-3) ──
  const startMediaRecorderFallback = async () => {
    if (
      typeof window === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      return;
    }
    if (isStartingRef.current || isListeningRef.current) {
      return;
    }
    isStartingRef.current = true;
    try {
      const ok = await initMicrophoneStream();
      if (
        !ok ||
        !micStreamRef.current ||
        !analyserRef.current ||
        callStateRef.current !== 'connected' ||
        isMutedRef.current ||
        isOnHoldRef.current
      ) {
        isStartingRef.current = false;
        return;
      }

      usingAudioFallbackRef.current = true;
      setUsingAudioFallback(true);
      isStartingRef.current = false;
      isListeningRef.current = true;
      setIsListening(true);

      const stream = micStreamRef.current;
      const analyser = analyserRef.current;
      const timeDomainBuf = new Uint8Array(analyser.fftSize);

      const preferredMimeTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
        'audio/mp4',
      ];
      const chosenMimeType =
        typeof MediaRecorder.isTypeSupported === 'function'
          ? preferredMimeTypes.find((t) => MediaRecorder.isTypeSupported(t)) || ''
          : '';

      let speechOnsetFrames = 0;
      let speechStartMs = 0;
      let lastSpeechMs = 0;
      let recordedChunks: BlobPart[] = [];

      const discardRecorder = () => {
        speechOnsetFrames = 0;
        recordedChunks = [];
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          try {
            mediaRecorderRef.current.ondataavailable = null;
            mediaRecorderRef.current.onstop = null;
            mediaRecorderRef.current.stop();
          } catch (e) {}
        }
        mediaRecorderRef.current = null;
        setInterimTranscript('');
      };

      if (mediaVadIntervalRef.current) {
        clearInterval(mediaVadIntervalRef.current);
      }

      mediaVadIntervalRef.current = setInterval(() => {
        if (
          callStateRef.current !== 'connected' ||
          isMutedRef.current ||
          isOnHoldRef.current ||
          !shouldListenRef.current
        ) {
          discardRecorder();
          return;
        }

        // In laptop speaker mode, keep MediaRecorder paused while AI audio plays + 480ms reverb tail
        // so laptop speaker output NEVER loops back into the mic. In headset mode, full-duplex stays active!
        if (
          audioModeRef.current === 'speaker' &&
          (isSpeakingRef.current ||
            isPlayingAudioRef.current ||
            audioQueueRef.current.length > 0 ||
            isAiTurnStreamingRef.current ||
            (lastAiSpeechEndedAtRef.current > 0 && Date.now() - lastAiSpeechEndedAtRef.current < 480))
        ) {
          discardRecorder();
          return;
        }

        analyser.getByteTimeDomainData(timeDomainBuf);
        let sumSq = 0;
        for (let i = 0; i < timeDomainBuf.length; i++) {
          const norm = (timeDomainBuf[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / timeDomainBuf.length);
        const now = Date.now();

        const activeRecorder = mediaRecorderRef.current;
        if (!activeRecorder || activeRecorder.state === 'inactive') {
          const aiActive = isSpeakingRef.current || isAiTurnStreamingRef.current || isLoadingRef.current;
          // Natural microphone sensitivity so laptop & headset mics capture every Arabic phrase reliably
          const onsetThreshold = aiActive ? 0.032 : 0.014;
          if (rms >= onsetThreshold) {
            speechOnsetFrames += 1;
            const requiredFrames = aiActive ? 3 : 2;
            if (speechOnsetFrames >= requiredFrames) {
              if (aiActive && (now - speechStartTimeRef.current > 550 || !isSpeakingRef.current)) {
                stopSpeaking(true);
                setWasInterrupted(true);
                setTimeout(() => setWasInterrupted(false), 3000);
              }
              speechOnsetFrames = 0;
              recordedChunks = [];
              try {
                const recorder = chosenMimeType
                  ? new MediaRecorder(stream, { mimeType: chosenMimeType })
                  : new MediaRecorder(stream);
                speechStartMs = now;
                lastSpeechMs = now;
                setInterimTranscript('جاري الاستماع لطلبك...');

                recorder.ondataavailable = (ev: BlobEvent) => {
                  if (ev.data && ev.data.size > 0) {
                    recordedChunks.push(ev.data);
                  }
                };

                recorder.onstop = async () => {
                  const chunks = recordedChunks;
                  recordedChunks = [];
                  if (mediaRecorderRef.current === recorder) {
                    mediaRecorderRef.current = null;
                  }
                  setInterimTranscript('');
                  const durationMs = Date.now() - speechStartMs;
                  if (
                    chunks.length === 0 ||
                    durationMs < 280 ||
                    callStateRef.current !== 'connected' ||
                    isMutedRef.current ||
                    isOnHoldRef.current
                  ) {
                    return;
                  }
                  const mimeType = recorder.mimeType || chosenMimeType || 'audio/webm';
                  const blob = new Blob(chunks, { type: mimeType });
                  if (blob.size < 800) return;

                  if (voiceWsRef.current?.readyState === WebSocket.OPEN) {
                    try {
                      const buf = await blob.arrayBuffer();
                      const base64Audio = arrayBufferToBase64(buf);
                      turnStartTimeRef.current = window.performance.now();
                      firstChunkReceivedRef.current = false;
                      setIsLoading(true);
                      isLoadingRef.current = true;
                      isAiTurnStreamingRef.current = true;
                      voiceWsRef.current.send(
                        JSON.stringify({
                          type: 'audio',
                          mime_type: mimeType,
                          data: base64Audio,
                        })
                      );
                    } catch (err) {
                      console.warn('MediaRecorder audio WS send failed:', err);
                      setIsLoading(false);
                      isLoadingRef.current = false;
                      isAiTurnStreamingRef.current = false;
                    }
                  }
                };

                mediaRecorderRef.current = recorder;
                recorder.start();
              } catch (recErr) {
                console.warn('MediaRecorder start failed:', recErr);
              }
            }
          } else {
            speechOnsetFrames = 0;
          }
        } else {
          // Recorder is actively capturing speech burst; wait patiently for natural pauses
          if (rms >= 0.010) {
            lastSpeechMs = now;
          }
          if (now - lastSpeechMs >= 1300 || now - speechStartMs >= 18000) {
            try {
              activeRecorder.stop();
            } catch (e) {
              mediaRecorderRef.current = null;
            }
          }
        }
      }, 50);
    } catch (err) {
      isStartingRef.current = false;
      console.warn('MediaRecorder fallback init failed:', err);
    }
  };

  // ── Full-Duplex Speech Recognition & Instant Barge-In Manager ──
  const startContinuousListening = () => {
    if (typeof window === 'undefined') return;
    if (isMutedRef.current || isOnHoldRef.current || callStateRef.current !== 'connected') {
      return;
    }
    // In laptop speaker mode, wait until AI finishes speaking to avoid acoustic self-hearing loop
    if (
      audioModeRef.current === 'speaker' &&
      (isSpeakingRef.current || isPlayingAudioRef.current || audioQueueRef.current.length > 0)
    ) {
      return;
    }
    // Always keep mic listening for full-duplex barge-in in both speaker and headset modes
    if (usingAudioFallbackRef.current || !('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      if (typeof navigator.mediaDevices?.getUserMedia === 'function' && typeof MediaRecorder !== 'undefined') {
        startMediaRecorderFallback();
      }
      return;
    }
    if (isStartingRef.current || isListeningRef.current) {
      return;
    }

    try {
      isStartingRef.current = true;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onresult = null;
          recognitionRef.current.onend = null;
          recognitionRef.current.onerror = null;
          recognitionRef.current.abort();
        } catch (e) {}
      }

      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'ar-EG';

      const processedFinalIndices = new Set<number>();

      const incompleteTrailingWords = new Set([
        'عاوز', 'عايز', 'عاوزه', 'عاوزة', 'عايزه', 'وعاوز', 'وعايز',
        'اريد', 'نريد', 'واريد', 'محتاج', 'حابب', 'ممكن',
        'طب', 'طيب', 'هات', 'اعطني', 'ضيف', 'ضف', 'زود', 'وزود', 'يزود', 'تزود', 'ازود',
        'زياده', 'زيادة', 'اكسترا', 'إكسترا', 'بس', 'يعني', 'وبعدين', 'عليها', 'عليه', 'فيها', 'فيه',
        'حجم', 'مقاس',
        'واحد', 'اتنين', 'اثنين', 'تلاته', 'ثلاثه', 'اربعه', 'خمسه',
        'و', 'او', 'مع', 'بدون', 'في', 'علي', 'الي', 'من', 'كمان', 'وكمان',
        'عنواني', 'العنوان', 'شارع', 'بجوار', 'جنب', 'قدام', 'امام', 'عماره', 'برج', 'لو', 'سمحت',
      ]);
      const starterOnlyWords = new Set([
        'انا', 'طب', 'طيب', 'ممكن', 'عاوز', 'عايز', 'اريد', 'نريد', 'محتاج', 'حابب', 'هات', 'و',
      ]);
      const quickConfirmPhrases = new Set([
        'نعم', 'ايوه', 'اه', 'تمام', 'لا', 'اكد', 'تاكيد', 'ايوه اكد', 'نعم اكد',
        'استلام', 'استلام من الفرع', 'توصيل', 'دليفري', 'ديليفري', 'خلاص', 'بس كده',
      ]);

      const flushBufferedUtterance = (rawUtterance: string) => {
        const cleaned = normalizeArabicFoodTranscript(rawUtterance.trim());
        pendingFinalTranscriptRef.current = '';
        lastInterimTextRef.current = '';
        setInterimTranscript('');
        if (cleaned.length < 2) return;

        if (
          isSelfEcho(
            cleaned,
            recentAiUtterancesRef.current,
            isSpeakingRef.current || isAiTurnStreamingRef.current,
            audioModeRef.current,
            lastAiSpeechEndedAtRef.current
          )
        ) {
          console.warn('[Echo Shield] Blocked self-speech feedback loop:', cleaned);
          return;
        }

        const normCleaned = normalizeVoiceText(cleaned);
        const nowMs = Date.now();
        if (
          normCleaned &&
          normCleaned === lastSentTranscriptRef.current.norm &&
          nowMs - lastSentTranscriptRef.current.at < 4500
        ) {
          console.debug('[STT Dedup] Suppressed duplicate SpeechRecognition transcript:', cleaned);
          return;
        }

        if (isSpeakingRef.current || isAiTurnStreamingRef.current || isLoadingRef.current) {
          triggerBargeIn(true, cleaned);
        }
        handleSendMessageRef.current(cleaned);
      };

      recognition.onstart = () => {
        if (speechStartWatchdogRef.current) {
          clearTimeout(speechStartWatchdogRef.current);
          speechStartWatchdogRef.current = null;
        }
        isStartingRef.current = false;
        isListeningRef.current = true;
        processedFinalIndices.clear();
        setIsListening(true);
        if (pendingFinalTranscriptRef.current) {
          setInterimTranscript(pendingFinalTranscriptRef.current);
        } else {
          setInterimTranscript('');
        }
      };

      // Instant Barge-In: detect voice when caller intentionally speaks to interrupt
      const triggerBargeIn = (force = false, candidateText = '') => {
        const browserSpeaking = typeof window !== 'undefined' && !!window.speechSynthesis?.speaking;
        if (!isSpeakingRef.current && !browserSpeaking && !force) return;

        // Grace Period: Ignore triggers within the first 600ms of AI speech start (prevents attack click false positives)
        if (!force && Date.now() - speechStartTimeRef.current < 600) {
          return;
        }

        // Echo protection: candidate text must not be an echo of AI speech
        if (
          candidateText &&
          isSelfEcho(candidateText, recentAiUtterancesRef.current, true, audioModeRef.current, lastAiSpeechEndedAtRef.current)
        ) {
          return;
        }

        stopSpeaking(true);
        setWasInterrupted(true);
        setTimeout(() => setWasInterrupted(false), 3000);
      };

      recognition.onspeechstart = () => {
        // In headset mode, allow immediate sound-onset barge-in; in speaker mode, onresult handles
        // echo-verified barge-in so the AI's speaker output never interrupts itself.
        if (audioModeRef.current === 'headset' && Date.now() - speechStartTimeRef.current > 450 && micLevelRef.current > 12) {
          triggerBargeIn();
        }
      };

      recognition.onresult = (event: any) => {
        lastWebSpeechResultAtRef.current = Date.now();
        loudMicWithoutResultFramesRef.current = 0;

        let newFinalChunk = '';
        let currentInterim = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            if (!processedFinalIndices.has(i)) {
              processedFinalIndices.add(i);
              newFinalChunk += ' ' + event.results[i][0].transcript;
            }
          } else {
            currentInterim += event.results[i][0].transcript;
          }
        }

        if (newFinalChunk.trim()) {
          const normalizedChunk = normalizeArabicFoodTranscript(newFinalChunk.trim());
          if (
            !isSelfEcho(
              normalizedChunk,
              recentAiUtterancesRef.current,
              isSpeakingRef.current || isAiTurnStreamingRef.current,
              audioModeRef.current,
              lastAiSpeechEndedAtRef.current
            )
          ) {
            pendingFinalTranscriptRef.current = `${pendingFinalTranscriptRef.current} ${normalizedChunk}`.trim();
          }
        }

        const trimmedInterim = normalizeArabicFoodTranscript(currentInterim.trim());
        if (
          trimmedInterim &&
          isSelfEcho(
            trimmedInterim,
            recentAiUtterancesRef.current,
            isSpeakingRef.current,
            audioModeRef.current,
            lastAiSpeechEndedAtRef.current
          )
        ) {
          return;
        }

        const combinedCandidate = normalizeArabicFoodTranscript(
          `${pendingFinalTranscriptRef.current} ${trimmedInterim}`.trim()
        );
        if (!combinedCandidate || combinedCandidate.length < 2) {
          return;
        }

        webSpeechNetworkErrorsRef.current = 0;

        if (isSpeakingRef.current || isAiTurnStreamingRef.current) {
          triggerBargeIn(true, combinedCandidate);
        }

        setInterimTranscript(combinedCandidate);
        lastInterimTextRef.current = combinedCandidate;

        if (interimSilenceTimerRef.current) {
          clearTimeout(interimSilenceTimerRef.current);
          interimSilenceTimerRef.current = null;
        }

        const cleanCheck = normalizeVoiceText(combinedCandidate);
        const tokensForEndCheck = cleanCheck ? cleanCheck.split(/\s+/).filter(Boolean) : [];
        const lastToken = tokensForEndCheck[tokensForEndCheck.length - 1] || '';
        const hasTrailingConnector =
          incompleteTrailingWords.has(lastToken) ||
          (tokensForEndCheck.length === 1 && starterOnlyWords.has(tokensForEndCheck[0]));
        const isQuickConfirm = quickConfirmPhrases.has(cleanCheck);
        const gotFinalResult = event.results[event.results.length - 1]?.isFinal === true;

        // Patient end-of-turn timers so natural mid-sentence pauses never cut the caller off
        const silenceWaitMs = hasTrailingConnector
          ? 2000
          : gotFinalResult && isQuickConfirm
          ? 650
          : gotFinalResult && cleanCheck.length >= 2
          ? 1100
          : 1400;

        const scheduleFlush = (delayMs: number, extensionsLeft: number) => {
          if (interimSilenceTimerRef.current) {
            clearTimeout(interimSilenceTimerRef.current);
          }
          interimSilenceTimerRef.current = setTimeout(() => {
            interimSilenceTimerRef.current = null;
            // Only extend if loud active speech is currently in progress (above ambient room noise)
            if (
              extensionsLeft > 0 &&
              !isMutedRef.current &&
              !isSpeakingRef.current &&
              micLevelRef.current > 35
            ) {
              scheduleFlush(550, extensionsLeft - 1);
              return;
            }
            const fullUtterance = normalizeArabicFoodTranscript(lastInterimTextRef.current || pendingFinalTranscriptRef.current);
            const normCheck = normalizeVoiceText(fullUtterance);
            const delayedTokens = normCheck ? normCheck.split(/\s+/).filter(Boolean) : [];
            if (
              !normCheck ||
              (delayedTokens.length === 1 && starterOnlyWords.has(delayedTokens[0]))
            ) {
              return;
            }
            flushBufferedUtterance(fullUtterance);
          }, delayMs);
        };

        scheduleFlush(silenceWaitMs, 2);
      };

      recognition.onerror = (e: any) => {
        isStartingRef.current = false;
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          setMicPermission('denied');
          isListeningRef.current = false;
          setIsListening(false);
          return;
        }
        if (e.error === 'network' || e.error === 'audio-capture') {
          webSpeechNetworkErrorsRef.current += 1;
          console.warn('Web Speech API error:', e.error, 'count=', webSpeechNetworkErrorsRef.current);
          if (
            webSpeechNetworkErrorsRef.current >= 2 &&
            typeof navigator.mediaDevices?.getUserMedia === 'function' &&
            typeof MediaRecorder !== 'undefined'
          ) {
            console.warn('Switching STT automatically to MediaRecorder + Groq Whisper fallback.');
            try {
              recognition.onend = null;
              recognition.abort();
            } catch {}
            recognitionRef.current = null;
            isListeningRef.current = false;
            startMediaRecorderFallback();
            return;
          }
        }
        if (e.error !== 'no-speech' && e.error !== 'aborted') {
          console.debug('Speech recognition event:', e.error);
        }
      };

      recognition.onend = () => {
        isStartingRef.current = false;
        isListeningRef.current = false;
        const bufferedFinal = pendingFinalTranscriptRef.current.trim();
        // Keep bufferedFinal alive across Chrome's automatic WebSpeech restarts so mid-sentence pauses aren't chopped.
        // Only schedule a delayed flush if no timer is already pending (new speech after restart will cancel it).
        if (
          bufferedFinal.length >= 2 &&
          !interimSilenceTimerRef.current &&
          callStateRef.current === 'connected' &&
          !isMutedRef.current &&
          !isOnHoldRef.current &&
          shouldListenRef.current &&
          !isSpeakingRef.current &&
          !isLoadingRef.current &&
          !isAiTurnStreamingRef.current
        ) {
          interimSilenceTimerRef.current = setTimeout(() => {
            interimSilenceTimerRef.current = null;
            const latest = (lastInterimTextRef.current || pendingFinalTranscriptRef.current).trim();
            if (
              latest.length >= 2 &&
              callStateRef.current === 'connected' &&
              !isMutedRef.current &&
              !isOnHoldRef.current &&
              !isSpeakingRef.current &&
              !isLoadingRef.current &&
              !isAiTurnStreamingRef.current
            ) {
              flushBufferedUtterance(latest);
            }
          }, 1200);
        }
        // Automatically restart speech recognition while call is connected and not muted
        // (In laptop speaker mode, wait for AI speech to finish before restarting; in headset mode, stay 100% always-on)
        const speakerAiBusy =
          audioModeRef.current === 'speaker' &&
          (isSpeakingRef.current ||
            isPlayingAudioRef.current ||
            audioQueueRef.current.length > 0 ||
            isAiTurnStreamingRef.current);
        if (
          callStateRef.current === 'connected' &&
          !isMutedRef.current &&
          !isOnHoldRef.current &&
          shouldListenRef.current &&
          !usingAudioFallbackRef.current &&
          !speakerAiBusy
        ) {
          setTimeout(() => {
            const stillBusyInSpeaker =
              audioModeRef.current === 'speaker' &&
              (isSpeakingRef.current ||
                isPlayingAudioRef.current ||
                audioQueueRef.current.length > 0 ||
                isAiTurnStreamingRef.current);
            if (
              callStateRef.current === 'connected' &&
              !isMutedRef.current &&
              !isOnHoldRef.current &&
              shouldListenRef.current &&
              !usingAudioFallbackRef.current &&
              !stillBusyInSpeaker &&
              !isListeningRef.current &&
              !isStartingRef.current
            ) {
              try {
                isStartingRef.current = true;
                recognition.start();
              } catch (err) {
                isStartingRef.current = false;
                startContinuousListening();
              }
            }
          }, 180);
        } else if (!usingAudioFallbackRef.current) {
          setIsListening(false);
          setInterimTranscript('');
        }
      };

      recognitionRef.current = recognition;
      if (speechStartWatchdogRef.current) {
        clearTimeout(speechStartWatchdogRef.current);
      }
      speechStartWatchdogRef.current = setTimeout(() => {
        speechStartWatchdogRef.current = null;
        if (
          isStartingRef.current &&
          !isListeningRef.current &&
          callStateRef.current === 'connected' &&
          !isMutedRef.current &&
          !isOnHoldRef.current &&
          shouldListenRef.current
        ) {
          console.warn('[STT Watchdog] Web Speech API failed to start in 3s; switching to Groq Whisper fallback.');
          isStartingRef.current = false;
          try {
            recognition.onend = null;
            recognition.abort();
          } catch {}
          recognitionRef.current = null;
          startMediaRecorderFallback();
        }
      }, 3000);
      recognition.start();
      if (micPermission !== 'granted') {
        initMicrophoneStream().catch(() => {});
      }
    } catch (e) {
      isStartingRef.current = false;
      console.warn('Speech recognition init error:', e);
    }
  };

  const stopListening = () => {
    shouldListenRef.current = false;
    isStartingRef.current = false;
    isListeningRef.current = false;
    lastInterimTextRef.current = '';
    pendingFinalTranscriptRef.current = '';
    if (interimSilenceTimerRef.current) {
      clearTimeout(interimSilenceTimerRef.current);
      interimSilenceTimerRef.current = null;
    }
    if (speakerResumeTimerRef.current) {
      clearTimeout(speakerResumeTimerRef.current);
      speakerResumeTimerRef.current = null;
    }
    if (mediaVadIntervalRef.current) {
      clearInterval(mediaVadIntervalRef.current);
      mediaVadIntervalRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.ondataavailable = null;
        mediaRecorderRef.current.onstop = null;
        mediaRecorderRef.current.stop();
      } catch (e) {}
    }
    mediaRecorderRef.current = null;
    try {
      if (recognitionRef.current) {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.abort();
      }
    } catch (e) {}
    setIsListening(false);
    setInterimTranscript('');
  };

  const handleMicToggle = async () => {
    if (isMuted) {
      setIsMuted(false);
      isMutedRef.current = false;
      shouldListenRef.current = true;
      if (micPermission !== 'granted') {
        await initMicrophoneStream();
      }
      startContinuousListening();
    } else {
      setIsMuted(true);
      isMutedRef.current = true;
      stopListening();
    }
  };

  // Synchronize refs and active listening lifecycle
  useEffect(() => {
    isMutedRef.current = isMuted;
    if (isMuted) {
      stopListening();
    } else if (callState === 'connected' && !isOnHold) {
      shouldListenRef.current = true;
      startContinuousListening();
    }
  }, [isMuted]);

  useEffect(() => {
    isOnHoldRef.current = isOnHold;
    if (isOnHold) {
      stopListening();
    } else if (callState === 'connected' && !isMuted) {
      shouldListenRef.current = true;
      startContinuousListening();
    }
  }, [isOnHold]);

  useEffect(() => {
    callStateRef.current = callState;
    if (callState === 'connected' && !isMuted && !isOnHold) {
      shouldListenRef.current = true;
      startContinuousListening();
    } else if (callState !== 'connected') {
      stopListening();
    }
  }, [callState]);

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Telephony Banner */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0">
              <PhoneCall className="h-5 w-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold text-slate-900 tracking-tight">🍽️ <bdi>{activeVenue.name}</bdi></h2>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>خط الطلبات المباشر</span>
                </span>
                <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 flex items-center gap-1.5">
                  <Volume2 className="h-3 w-3 text-emerald-600" />
                  <span>المساعد الذكي الصوتي — <bdi dir="ltr">VoiceDine</bdi></span>
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5" dir="auto">
                {activeVenue.address || 'خدمة الطلبات الهاتفية المباشرة'}
                {activeVenue.phone ? (
                  <>
                    {' • هاتف: '}
                    <span dir="ltr" className="font-mono">{activeVenue.phone}</span>
                  </>
                ) : null}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Latency & SLA Telemetry Pill (Feature 21) */}
            {turnLatency ? (
              <div
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                  turnLatency.isSub700
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-amber-50 border-amber-200 text-amber-800'
                }`}
              >
                <span className="flex items-center gap-1">
                  <span>الاستجابة:</span>
                  <span dir="ltr" className="font-mono font-bold">{turnLatency.totalMs}ms</span>
                </span>
                <span>•</span>
                <span className="text-[10px]">
                  {turnLatency.isSub700 ? (
                    <>✓ يطابق الهدف (<span dir="ltr" className="font-mono">&lt; 700ms</span>)</>
                  ) : (
                    <>⚠ تجاوز الهدف (<span dir="ltr" className="font-mono">&lt; 700ms</span>)</>
                  )}
                </span>
                {turnLatency.serverMs != null && (
                  <span className="text-[10px] text-slate-600 font-normal hidden sm:inline">
                    (سيرفر: <span dir="ltr" className="font-mono">{turnLatency.serverMs}ms</span>)
                  </span>
                )}
              </div>
            ) : (
              <div className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-600 flex items-center gap-1.5">
                <span>مستهدف سرعة الرد:</span>
                <span dir="ltr" className="text-emerald-700 font-mono font-bold">&lt; 700ms</span>
                <span className="text-[10px] text-slate-500 hidden sm:inline">(في انتظار التحدث)</span>
              </div>
            )}

            {/* 1-Click Complete Session Reset (Feature 23) */}
            <button
              onClick={handleResetSession}
              title="إعادة تعيين الجلسة والطلب (1-Click Reset)"
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200 hover:border-rose-200 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">إعادة ضبط</span>
            </button>
          </div>
        </div>

        {/* ── Main Two-Column Layout: Smartphone Handset (Left) + Thermal POS Receipt (Right) ── */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* ═══════════════════════════════════════════════════
              LEFT COLUMN: THE SMARTPHONE HANDSET (6 Columns)
          ═══════════════════════════════════════════════════════ */}
          <div className="md:col-span-6 flex justify-center">
            <div data-dark-surface="true" className="w-full max-w-[420px] phone-chassis overflow-hidden flex flex-col h-[780px] select-none">
              {/* Dynamic Island & Phone Top Hardware */}
              <div className="pt-3 px-6 flex items-center justify-between z-20">
                <div className="text-[11px] font-semibold text-white tracking-wide font-mono">
                  {currentTime}
                </div>

                {/* Speaker slit & camera island */}
                <div className="flex items-center gap-2 px-3 py-1 dynamic-island">
                  <div className="phone-speaker-slit" />
                  <div className="h-2.5 w-2.5 rounded-full bg-[#111] border border-white/10" />
                </div>

                {/* Phone hardware indicators */}
                <div className="flex items-center gap-1.5 text-white/80">
                  <Signal className="h-3 w-3" />
                  <Wifi className="h-3 w-3" />
                  <Battery className="h-3.5 w-3.5 text-emerald-400" />
                </div>
              </div>

              {/* ── State 1: DIALPAD SCREEN ── */}
              {callState === 'dialer' && (
                <div className="flex-1 flex flex-col justify-between p-4 overflow-y-auto">
                  <div className="text-center space-y-1 mt-1">
                    <div className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold">
                      {activeVenue.name} — فرع المنصورة
                    </div>
                    <div className="text-xl font-bold text-white tracking-wider font-mono h-8 flex items-center justify-center">
                      {dialedNumber}
                    </div>
                    <p className="text-[10px] text-emerald-400">خدمة التوصيل السريع بالمنصورة وطلخا • الخط الساخن</p>
                  </div>

                  {/* Dialpad Matrix (1-9, *, 0, #) */}
                  <div className="grid grid-cols-3 gap-3 px-4 my-auto">
                    {[
                      { key: '1', sub: '' },
                      { key: '2', sub: 'ABC' },
                      { key: '3', sub: 'DEF' },
                      { key: '4', sub: 'GHI' },
                      { key: '5', sub: 'JKL' },
                      { key: '6', sub: 'MNO' },
                      { key: '7', sub: 'PQRS' },
                      { key: '8', sub: 'TUV' },
                      { key: '9', sub: 'WXYZ' },
                      { key: '*', sub: '' },
                      { key: '0', sub: '+' },
                      { key: '#', sub: '' },
                    ].map((item) => (
                      <button
                        key={item.key}
                        onClick={() => handleKeypadPress(item.key)}
                        className="h-14 w-14 mx-auto keypad-btn"
                      >
                        <span className="text-lg font-bold text-white">{item.key}</span>
                        {item.sub && <span className="text-[8px] font-semibold text-slate-400">{item.sub}</span>}
                      </button>
                    ))}
                  </div>

                  {/* Call Action Button */}
                  <div className="flex items-center justify-center gap-8 pt-2 pb-1">
                    <button
                      onClick={() => setDialedNumber((prev) => prev.slice(0, -1))}
                      className="p-2.5 text-slate-400 hover:text-white transition"
                      title="مسح"
                    >
                      <Delete className="h-5 w-5" />
                    </button>

                    <button
                      onClick={handleStartCall}
                      aria-label="بدء المكالمة"
                      title="بدء المكالمة"
                      className="h-16 w-16 rounded-full call-btn-accept flex items-center justify-center text-white shadow-xl"
                    >
                      <PhoneCall className="h-7 w-7" />
                    </button>

                    <button
                      onClick={() => setDialedNumber(activeVenue.phone || '')}
                      className="p-2.5 text-slate-400 hover:text-white transition"
                      title="إعادة تعيين الرقم"
                    >
                      <RotateCcw className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              )}

              {/* ── State 2: RINGING / CONNECTING SCREEN ── */}
              {callState === 'ringing' && (
                <div className="flex-1 flex flex-col items-center justify-between p-8 text-center my-auto">
                  <div className="space-y-2 mt-12">
                    <div className="text-xs uppercase tracking-widest text-emerald-400 font-bold animate-pulse">
                      جاري الاتصال بـ {activeVenue.name}...
                    </div>
                    <h3 className="text-2xl font-bold text-white tracking-tight">{activeVenue.name}</h3>
                    <p className="text-xs text-slate-400 font-mono">{activeVenue.phone || '—'}</p>
                  </div>

                  {/* Radar Pulse Ring Avatar */}
                  <div className="relative my-12">
                    <div className="absolute inset-0 rounded-full bg-emerald-500/20 ring-radar" />
                    <div className="h-28 w-28 rounded-full bg-gradient-to-tr from-emerald-600 via-teal-600 to-indigo-600 flex items-center justify-center text-white shadow-2xl relative z-10">
                      <PhoneCall className="h-12 w-12 animate-pulse" />
                    </div>
                  </div>

                  <div className="space-y-6 w-full mb-8">
                    <div className="text-xs text-slate-300">جاري تحويل المكالمة للمساعد الذكي الصوتي (VoiceDine)...</div>
                    <button
                      onClick={handleEndCall}
                      className="h-16 w-16 mx-auto rounded-full call-btn-reject flex items-center justify-center text-white shadow-xl"
                    >
                      <PhoneOff className="h-7 w-7" />
                    </button>
                  </div>
                </div>
              )}

              {/* ── State 3: CONNECTED IN-CALL SCREEN ── */}
              {callState === 'connected' && (
                <div className="flex-1 flex flex-col overflow-hidden relative">
                  {/* Call Header */}
                  <div className="px-5 pt-3 pb-2 text-center border-b border-white/10 bg-black/20">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 font-bold">
                        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                        <span>متصل الآن</span>
                      </div>
                      <div className="text-xs font-mono font-bold text-white bg-white/10 px-2.5 py-0.5 rounded-full">
                        {formatTimer(callDuration)}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1 shadow-sm">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          <span>صوت عالي الدقة HD</span>
                        </div>
                      </div>
                    </div>


                    <div className="mt-1">
                      <div className="text-sm font-bold text-white">{activeVenue.name} (المساعد الصوتي الذكي - VoiceDine)</div>
                      <div className="text-[10px] text-slate-400">مكالمة هاتفية جارية • فرع المنصورة</div>
                      <div className="mt-1 flex items-center justify-center gap-1.5 flex-wrap">
                        <span className="text-[9px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          <span>مكالمة صوتية مباشرة</span>
                        </span>
                        <span className="text-[9px] font-semibold px-2 py-0.5 rounded-full bg-slate-800/80 text-slate-300 border border-slate-700">
                          المشاية السفلية
                        </span>
                      </div>
                    </div>

                    {/* Real-Time Voice Waveform Equalizer (Responsive to caller voice & AI) */}
                    <div className="flex items-center justify-center gap-1 h-8 mt-2">
                      {[12, 24, 16, 32, 20, 28, 14, 22, 30, 18, 10, 26].map((h, i) => {
                        const isSpeakingAI = isSpeaking;
                        const hasUserVoice = !isMuted && micLevel > 4;
                        const dynamicHeight = isMuted || isOnHold
                          ? 4
                          : isSpeakingAI
                          ? Math.max(6, Math.min(30, h))
                          : hasUserVoice
                          ? Math.max(6, Math.min(32, Math.round((micLevel / 100) * 32 * ((i % 3) * 0.35 + 0.65))))
                          : 4;

                        return (
                          <div
                            key={i}
                            className={`w-1 rounded-full transition-all duration-75 ${
                              hasUserVoice
                                ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
                                : isSpeakingAI
                                ? 'bg-gradient-to-t from-teal-500 to-emerald-300 animate-pulse'
                                : 'bg-white/20'
                            }`}
                            style={{ height: `${dynamicHeight}px` }}
                          />
                        );
                      })}
                    </div>

                    {/* Live Unified Voice Turn-State Pill */}
                    {!isOnHold && (
                      <div className="mt-1.5 flex items-center justify-center gap-2 text-[10px]">
                        {micPermission === 'denied' ? (
                          <button
                            type="button"
                            onClick={() => initMicrophoneStream()}
                            className="text-rose-300 hover:text-white font-bold flex items-center gap-1 bg-rose-500/20 px-2.5 py-0.5 rounded-full border border-rose-500/40 transition"
                          >
                            <AlertTriangle className="h-3 w-3 text-rose-400" /> الميكروفون محجوب • اضغط للسماح
                          </button>
                        ) : isMuted ? (
                          <span className="text-slate-400 flex items-center gap-1 bg-white/5 px-2.5 py-0.5 rounded-full">
                            <MicOff className="h-3 w-3 text-rose-400" /> تم كتم صوت الميكروفون
                          </span>
                        ) : wasInterrupted ? (
                          <span className="text-emerald-200 font-bold flex items-center gap-1.5 bg-emerald-500/25 px-3 py-0.5 rounded-full border border-emerald-400/40">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 animate-ping" />
                            تمت المقاطعة — تفضل بالحديث
                          </span>
                        ) : isSpeaking ? (
                          <span className="text-teal-200 font-semibold flex items-center gap-1.5 bg-teal-500/20 px-3 py-0.5 rounded-full border border-teal-400/35">
                            <Volume2 className="h-3 w-3 text-teal-300" />
                            {audioMode === 'speaker'
                              ? 'يتحدث الآن — منع الصدى نشط (اضغط مقاطعة أو Space)'
                              : 'يتحدث الآن — يمكنك مقاطعته بالصوت مباشرة'}
                          </span>
                        ) : isLoading ? (
                          <span className="text-amber-200 font-semibold flex items-center gap-1.5 bg-amber-500/15 px-3 py-0.5 rounded-full border border-amber-400/35">
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-300 animate-ping" />
                            يفكر ويسجل...
                          </span>
                        ) : micLevel > 5 || interimTranscript ? (
                          <span className="text-emerald-300 font-bold flex items-center gap-1.5 bg-emerald-500/20 px-3 py-0.5 rounded-full border border-emerald-500/40">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                            يستمع إليك...
                          </span>
                        ) : (
                          <span className="text-emerald-400/90 flex items-center gap-1.5 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/25">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                            الميكروفون متصل ومستعد
                          </span>
                        )}
                      </div>
                    )}

                    {isOnHold && (
                      <div className="mt-1 py-0.5 px-2 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold animate-pulse">
                        المكالمة معلقة (قيد الانتظار)
                      </div>
                    )}
                  </div>

                  {/* In-Call Conversation Bubbles Feed */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin">
                    {messages.map((m) => {
                      if (m.role === 'tool') {
                        return null; // Keep natural phone conversation clean of backend tool payloads
                      }

                      const isUser = m.role === 'customer';
                      return (
                        <div key={m.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                          <div
                            className={`max-w-[82%] rounded-2xl p-3 text-xs leading-relaxed shadow-md ${
                              isUser
                                ? 'bg-gradient-to-br from-emerald-600 to-teal-700 text-white rounded-tr-none'
                                : 'bg-[#1a1d2e]/90 border border-white/10 text-slate-100 rounded-tl-none'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-3 text-[9px] opacity-70 mb-1">
                              <span className="font-semibold">{isUser ? 'أنت (العميل)' : 'VoiceDine (المساعد الصوتي الذكي)'}</span>
                              <span>{m.timestamp}</span>
                            </div>
                            <p className="font-medium" dir="auto">{m.content}</p>
                          </div>
                        </div>
                      );
                    })}
                    {isLoading && (
                      <div className="flex justify-start">
                        <div className="rounded-2xl rounded-tl-none bg-[#1a1d2e] border border-white/10 px-3 py-2 text-xs text-slate-400 flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                          <span>جاري تسجيل الطلب والرد...</span>
                        </div>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Slide-Up DTMF Keypad Overlay */}
                  {showKeypad && (
                    <div className="absolute inset-x-0 bottom-36 bg-[#0e101a]/95 backdrop-blur-xl border-t border-white/10 p-4 z-30 animate-in slide-in-from-bottom duration-200">
                      <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
                        <span className="text-[11px] font-bold text-slate-300">DTMF In-Call Keypad</span>
                        <button
                          onClick={() => setShowKeypad(false)}
                          className="text-xs text-indigo-400 hover:text-white"
                        >
                          Close Keypad
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((k) => (
                          <button
                            key={k}
                            onClick={() => handleKeypadPress(k)}
                            className="h-10 rounded-xl bg-white/5 hover:bg-white/15 text-white font-bold text-sm flex items-center justify-center transition"
                          >
                            {k}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Speaking Indicator with Quick Interrupt Button */}
                  {isSpeaking && (
                    <div className="px-3 py-1.5 bg-emerald-500/15 border-t border-emerald-500/30 text-xs text-emerald-200 flex items-center justify-between animate-pulse">
                      <div className="flex items-center gap-2">
                        <Volume2 className="h-4 w-4 text-emerald-400 animate-bounce flex-shrink-0" />
                        <span className="font-semibold">المساعد الذكي يتحدث الآن...</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            shouldListenRef.current = true;
                            stopSpeaking(true);
                            setWasInterrupted(true);
                            setTimeout(() => setWasInterrupted(false), 3000);
                          }}
                          className="text-[10px] px-2.5 py-0.5 rounded-full bg-rose-500/30 hover:bg-rose-500/50 text-rose-200 border border-rose-400/40 font-bold transition flex items-center gap-1 cursor-pointer"
                          title="اضغط لمقاطعة الحديث"
                        >
                          ✋ مقاطعة للحديث
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Interruption Notice */}
                  {wasInterrupted && (
                    <div className="px-3 py-1.5 bg-emerald-500/15 border-t border-emerald-500/30 text-xs text-emerald-200 flex items-center justify-between animate-in fade-in duration-150">
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse flex-shrink-0" />
                        <span className="font-semibold">تفضل، أنا في الاستماع...</span>
                      </div>
                    </div>
                  )}

                  {/* Real-Time Hands-Free Always-Open Microphone Banner */}
                  {!isMuted && !isOnHold && (
                    <div className="px-3 py-1.5 bg-emerald-500/10 border-t border-emerald-500/20 text-[11px] text-emerald-300 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0 flex-1">
                        <span className={`h-2 w-2 rounded-full ${isListening ? 'bg-emerald-400 animate-ping' : 'bg-amber-400'} shrink-0`} />
                        <span className="font-bold shrink-0">
                          {usingAudioFallback ? 'المايك المباشر:' : 'المايك:'}
                        </span>
                        <span className="text-white/90 truncate text-[10.5px]" dir="auto">
                          {interimTranscript || (isListening ? 'تحدث مباشرة بكل راحة' : 'اضغط لتشغيل المايك')}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            const nextMode = audioMode === 'speaker' ? 'headset' : 'speaker';
                            setAudioMode(nextMode);
                            audioModeRef.current = nextMode;
                            if (callState === 'connected' && !isMuted && !isOnHold) {
                              startContinuousListening();
                            }
                          }}
                          className={`px-2 py-0.5 rounded-md border text-[9.5px] font-bold transition flex items-center gap-1 ${
                            audioMode === 'speaker'
                              ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 hover:bg-amber-500/30'
                              : 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/30'
                          }`}
                          title={
                            audioMode === 'speaker'
                              ? 'وضع مكبر الصوت (سبيكر). اضغط للتبديل لسماعات الأذن.'
                              : 'وضع سماعات الأذن. اضغط للتبديل لمكبر الصوت.'
                          }
                        >
                          {audioMode === 'speaker' ? (
                            <>
                              <Volume2 className="h-3 w-3" />
                              <span>سبيكر</span>
                            </>
                          ) : (
                            <>
                              <Headphones className="h-3 w-3" />
                              <span>سماعة</span>
                            </>
                          )}
                        </button>
                        {!isListening && (
                          <button
                            type="button"
                            onClick={() => {
                              shouldListenRef.current = true;
                              initMicrophoneStream().then(() => startContinuousListening());
                            }}
                            className="text-[9.5px] text-white bg-emerald-600 hover:bg-emerald-500 px-2 py-0.5 rounded-md font-bold transition shadow-sm"
                          >
                            تشغيل
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Muted Banner */}
                  {isMuted && (
                    <div className="px-3 py-1.5 bg-rose-500/20 border-t border-rose-500/30 text-xs text-rose-300 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <MicOff className="h-3.5 w-3.5 text-rose-400" />
                        <span className="font-bold">تم كتم صوت الميكروفون</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsMuted(false)}
                        className="text-[10px] text-white underline hover:text-rose-200"
                      >
                        اضغط لإلغاء الكتم
                      </button>
                    </div>
                  )}

                  {/* Customer Voice & Text Utterance Input Bar */}
                  <div className="p-3 bg-black/40 border-t border-white/10">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleSendMessage();
                      }}
                      className="flex items-center gap-2"
                    >
                      <button
                        type="button"
                        onClick={handleMicToggle}
                        className={`p-2.5 rounded-xl border transition shrink-0 ${
                          !isMuted
                            ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400 shadow-sm'
                            : 'bg-rose-500/20 border-rose-500/40 text-rose-400'
                        }`}
                        title={!isMuted ? 'المايك مفتوح (اضغط للكتم)' : 'المايك مكتوم (اضغط للتحدث)'}
                      >
                        {!isMuted ? <Mic className="h-4 w-4 animate-pulse" /> : <MicOff className="h-4 w-4" />}
                      </button>

                      <input
                        type="text"
                        dir="auto"
                        value={inputSpeech}
                        onChange={(e) => setInputSpeech(e.target.value)}
                        placeholder="تحدث بالمايك أو اكتب طلبك..."
                        className="flex-1 min-w-0 bg-white/10 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-400"
                      />

                      <button
                        type="submit"
                        aria-label="إرسال الطلب"
                        title="إرسال الطلب"
                        disabled={!inputSpeech.trim() || isLoading}
                        className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition disabled:opacity-40 shrink-0"
                      >
                        <Send className="h-4 w-4" />
                      </button>
                    </form>
                  </div>

                  {/* ── Circular Phone In-Call Controls ── */}
                  <div className="p-4 bg-[#0a0b12] border-t border-white/10">
                    <div className="grid grid-cols-5 gap-2 text-center">
                      {/* 1. Mute */}
                      <button
                        onClick={() => setIsMuted(!isMuted)}
                        className={`h-11 w-11 mx-auto call-control-circle flex items-center justify-center ${
                          isMuted ? 'active text-rose-400' : 'text-slate-300'
                        }`}
                        title="Mute Call"
                      >
                        {isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                      </button>

                      {/* 2. Keypad Toggle */}
                      <button
                        onClick={() => setShowKeypad(!showKeypad)}
                        className={`h-11 w-11 mx-auto call-control-circle flex items-center justify-center ${
                          showKeypad ? 'active text-indigo-300' : 'text-slate-300'
                        }`}
                        title="Show Keypad"
                      >
                        <Hash className="h-4 w-4" />
                      </button>

                      {/* 3. Speaker / Audio */}
                      <button
                        onClick={() => setIsSpeakerOn(!isSpeakerOn)}
                        className={`h-11 w-11 mx-auto call-control-circle flex items-center justify-center ${
                          isSpeakerOn ? 'active text-emerald-400' : 'text-slate-500'
                        }`}
                        title="Toggle Speaker Output"
                      >
                        {isSpeakerOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                      </button>

                      {/* 4. Hold */}
                      <button
                        onClick={() => {
                          const nextHold = !isOnHold;
                          if (nextHold && (isSpeakingRef.current || isAiTurnStreamingRef.current)) {
                            stopSpeaking(true);
                          }
                          setIsOnHold(nextHold);
                        }}
                        className={`h-11 w-11 mx-auto call-control-circle flex items-center justify-center ${
                          isOnHold ? 'active text-amber-400' : 'text-slate-300'
                        }`}
                        title="Put Call on Hold"
                      >
                        {isOnHold ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                      </button>

                      {/* 5. End Call (Hang Up) */}
                      <button
                        onClick={handleEndCall}
                        className="h-11 w-11 mx-auto rounded-full call-btn-reject flex items-center justify-center text-white"
                        title="Hang Up"
                      >
                        <PhoneOff className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-5 gap-2 text-[9px] text-slate-400 text-center mt-1.5">
                      <span>{isMuted ? 'Unmute' : 'Mute'}</span>
                      <span>Keypad</span>
                      <span>Speaker</span>
                      <span>{isOnHold ? 'Resume' : 'Hold'}</span>
                      <span className="text-red-400 font-semibold">End</span>
                    </div>
                  </div>
                </div>
              )}

              {/* ── State 4: CALL ENDED SCREEN ── */}
              {callState === 'ended' && (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-6 my-auto">
                  <div className="h-20 w-20 rounded-full bg-red-500/20 border border-red-500/30 flex items-center justify-center text-red-400">
                    <PhoneOff className="h-10 w-10" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">تم إنهاء المكالمة</h3>
                    <p className="text-xs text-slate-400 mt-1">مدة المكالمة: {formatTimer(callDuration)}</p>
                    {orderDraft.items.length > 0 && (
                      <p className="text-xs text-emerald-400 mt-2 font-semibold">
                        {orderDraft.orderNumber ? `تم تسجيل طلب رقم #${orderDraft.orderNumber} بنجاح` : 'تم إرسال الطلب بنجاح'}
                      </p>
                    )}
                  </div>

                  <button
                    onClick={handleRedial}
                    className="flex items-center gap-2 px-6 py-3 rounded-full call-btn-accept text-white text-xs font-bold shadow-xl"
                  >
                    <PhoneCall className="h-4 w-4" />
                    <span>إعادة الاتصال بالمطعم</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* ═══════════════════════════════════════════════════
              RIGHT COLUMN: LIVE POS THERMAL TICKET (6 Columns)
          ═══════════════════════════════════════════════════════ */}
          <div className="md:col-span-6 space-y-4">
            {/* Caller CRM & Memory Profile Card (caller-crm-and-memory skill) */}
            {callerProfile && (
              <div className="glass-card p-3.5 border border-emerald-200 bg-emerald-50/60 rounded-2xl space-y-2.5 shadow-sm">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-full bg-emerald-600 flex items-center justify-center text-white font-bold text-xs shadow-sm">
                      {callerProfile.name ? callerProfile.name.charAt(0) : 'C'}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 flex items-center gap-2 flex-wrap">
                        <span>{callerProfile.name}</span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold border border-emerald-200">
                          عميل دائم • {callerProfile.order_count || 1} طلبات
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-600 mt-0.5">
                        الوجبة المفضلة: <span className="text-slate-900 font-semibold">{callerProfile.favorite_item}</span>
                      </div>
                    </div>
                  </div>
                  {callerProfile.favorite_item && (
                    <button
                      type="button"
                      onClick={() => {
                        if (callState !== 'connected') {
                          setCallState('connected');
                          callStateRef.current = 'connected';
                        }
                        handleSendMessage(`عايز الأوردر المعتاد بتاعي: ${callerProfile.favorite_item}`);
                      }}
                      disabled={isLoading}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] transition flex items-center gap-1 shadow-sm disabled:opacity-40 whitespace-nowrap"
                      title="طلب الأوردر المعتاد للعميل"
                    >
                      <Sparkles className="h-3 w-3" />
                      طلب المعتاد (سريع)
                    </button>
                  )}
                </div>

                {callerProfile.allergy && callerProfile.allergy !== 'None' && callerProfile.allergy !== 'None recorded' && (
                  <div className="flex items-center gap-2 text-[10px] font-bold text-rose-800 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-xl">
                    <AlertTriangle className="h-3.5 w-3.5 text-rose-600 flex-shrink-0" />
                    <span>تنبيه حساسية: {callerProfile.allergy} (يُرجى إبلاغ المطبخ)</span>
                  </div>
                )}
              </div>
            )}


            {/* Authentic Thermal Paper POS Receipt */}
            <div className="relative pt-3 pb-3">

              <div className="thermal-receipt p-6 rounded-sm space-y-4 text-xs font-sans select-none">
                <div className="receipt-zigzag-top" />

                {/* Receipt Header */}
                <div className="text-center space-y-1 pb-3 border-b-2 border-dashed border-gray-400">
                  <div className="text-base font-black" dir="auto">{activeVenue.name}</div>
                  {activeVenue.address ? <div className="text-[11px] text-gray-700 font-bold" dir="auto">{activeVenue.address}</div> : null}
                  {activeVenue.phone ? <div className="text-[10px] text-gray-600 font-mono" dir="ltr">TEL: {activeVenue.phone}</div> : null}
                  <div className="text-[10px] text-gray-800 font-bold font-mono uppercase pt-1">
                    OFFICIAL KITCHEN DISPATCH TICKET
                  </div>
                </div>

                {/* Ticket Meta */}
                <div className="text-[11px] space-y-1 py-2 border-b border-dashed border-gray-400">
                  <div className="flex justify-between">
                    <span>TICKET #: {orderDraft.orderNumber ? `LPOS-${orderDraft.orderNumber}` : '[مسودة جديدة]'}</span>
                    <span>TERM: POS-01</span>
                  </div>
                  <div className="flex justify-between items-baseline gap-3">
                    <span className="truncate">CALLER: {orderDraft.customerName}</span>
                    <span className="font-bold shrink-0">
                      {orderDraft.orderType === 'delivery' ? 'النوع: توصيل دليفري' : 'النوع: استلام من المطعم'}
                    </span>
                  </div>
                  {(orderDraft.deliveryAddress || orderDraft.orderType === 'delivery') ? (
                    <div
                      dir="auto"
                      className="flex justify-between gap-2 pt-1 text-[11px] font-bold text-gray-900 bg-amber-100/70 px-2 py-1 rounded border border-amber-300"
                    >
                      <span className="shrink-0">عنوان التوصيل:</span>
                      <span className="text-right">
                        {orderDraft.deliveryAddress || '[بانتظار تحديد عنوان التوصيل...]'}
                      </span>
                    </div>
                  ) : (
                    <div dir="auto" className="flex justify-between gap-2 text-[10px] text-gray-700">
                      <span>الاستلام:</span>
                      <span className="font-semibold">استلام من المطعم (فرع المنصورة)</span>
                    </div>
                  )}
                  <div className="flex justify-between text-gray-600">
                    <span suppressHydrationWarning>DATE: {mounted ? new Date().toLocaleDateString() : 'Today'}</span>
                    <span suppressHydrationWarning>TIME: {mounted ? new Date().toLocaleTimeString() : '12:00:00 PM'}</span>
                  </div>
                </div>

                {/* Line Items Table */}
                <div className="space-y-2 py-2 border-b-2 border-dashed border-gray-400">
                  <div className="flex justify-between text-[11px] font-bold pb-1 border-b border-gray-300">
                    <span>QTY  ITEM</span>
                    <span>TOTAL</span>
                  </div>

                  {orderDraft.items.length === 0 ? (
                    <div className="py-4 text-center text-gray-400 italic">
                      [فاتورة فارغة — لم يتم إضافة أصناف بعد]
                    </div>
                  ) : (
                    orderDraft.items.map((item, idx) => (
                      <div key={item.id || idx} className="space-y-0.5">
                        <div className="flex items-start justify-between font-bold gap-2">
                          <div className="flex items-start gap-1.5 min-w-0">
                            <span dir="ltr" className="font-mono shrink-0">{item.quantity}x</span>
                            <span dir="auto" className="font-sans">
                              {item.name} {item.size ? `(${item.size})` : ''}
                            </span>
                          </div>
                          <span dir="ltr" className="font-mono shrink-0">{formatEGP(item.price || item.unit_price * item.quantity)}</span>
                        </div>
                        {item.modifiers && item.modifiers.length > 0 && (
                          <div dir="auto" className="pr-3 pl-3 text-[11px] font-sans font-semibold text-amber-900/90 space-y-0.5">
                            {item.modifiers.map((mod, mi) => (
                              <div key={mi}>• {mod}</div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>

                {/* Pricing & Taxes */}
                <div className="space-y-1 text-[11px]">
                  <div className="flex justify-between">
                    <span>المجموع الفرعي:</span>
                    <span>{formatEGP(orderDraft.subtotal)}</span>
                  </div>
                  {(orderDraft.discountAmount ?? 0) > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>الخصم:</span>
                      <span>-{formatEGP(orderDraft.discountAmount || 0)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-gray-700">
                    <span>الضريبة ({(activeVenue.tax_rate * 100).toFixed(0)}%):</span>
                    <span>{formatEGP(orderDraft.tax)}</span>
                  </div>
                  {orderDraft.deliveryFee > 0 && (
                    <div className="flex justify-between text-gray-800 font-semibold">
                      <span>رسوم التوصيل:</span>
                      <span>{formatEGP(orderDraft.deliveryFee)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm font-black pt-2 border-t-2 border-dashed border-gray-400">
                    <span>الإجمالي الكلي:</span>
                    <span>{formatEGP(orderDraft.total)}</span>
                  </div>
                  <div className="flex justify-between text-[10px] text-gray-600 pt-1">
                    <span>طريقة الدفع:</span>
                    <span className="font-bold text-amber-700">{formatPaymentMethod(orderDraft.paymentMethod)}</span>
                  </div>
                </div>

                {/* Status Stamp */}
                <div className="pt-2 text-center">
                  <div
                    className={`inline-block px-4 py-1.5 rounded border-2 font-black tracking-widest text-xs uppercase ${
                      orderDraft.status === 'ACCEPTED' || orderDraft.status === 'SENT_TO_POS'
                        ? 'border-emerald-700 text-emerald-800 bg-emerald-100'
                        : orderDraft.status === 'CONFIRMED'
                        ? 'border-blue-700 text-blue-800 bg-blue-100'
                        : 'border-gray-600 text-gray-800 bg-gray-100'
                    }`}
                  >
                    [{orderDraft.status}]
                  </div>
                  <div className="text-[9px] text-gray-500 mt-1 uppercase">شكراً لاتصالكم بـ {activeVenue.name}</div>
                </div>

                <div className="receipt-zigzag-bottom" />
              </div>
            </div>

            {/* Quick Ticket Action Buttons (Feature 13: 2-column layout without fake SMS) */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  const confirmMsg =
                    orderDraft.orderType === 'delivery' && orderDraft.deliveryAddress
                      ? 'العنوان صحيح، أكد الطلب وأرسله للمطبخ الآن'
                      : orderDraft.orderType === 'delivery'
                      ? 'أكد الطلب دليفري'
                      : 'استلام من الفرع، أكد الطلب وأرسله للمطبخ الآن';
                  handleSendMessage(confirmMsg);
                }}
                disabled={orderDraft.items.length === 0 || isLoading}
                className="btn-primary flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>تأكيد للمطبخ</span>
              </button>

              <button
                onClick={() => window.print()}
                className="btn-ghost flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold bg-white/5 hover:bg-white/10 border border-white/10"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>طباعة</span>
              </button>
            </div>

          </div>
        </div>
      </div>
    </AppShell>
  );
}
