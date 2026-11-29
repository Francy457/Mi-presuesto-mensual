import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  FileAudio,
  ImagePlus,
  Mic,
  Send,
  Sparkles,
  Square,
  User,
  X,
} from 'lucide-react';
import {
  CATEGORY_ORDER,
  CURRENT_ISO_DATE,
  type ExpenseCategory,
  type MovementItem,
  formatCOP,
  formatIsoDateLabel,
  getBudgetSummary,
  sortMovementsChronologicalDesc,
} from '../data/budgetData';

export interface RegisteredExpenseConfirmation {
  amount: number;
  date: string;
  description: string;
  category: ExpenseCategory;
}

export interface AssistantAttachmentPreview {
  kind: 'image' | 'audio';
  mimeType: string;
  data: string;
  fileName: string;
  previewUrl?: string;
}

export interface AssistantChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  isError?: boolean;
  registeredExpense?: RegisteredExpenseConfirmation;
  modelUsed?: string;
  transcript?: string;
  attachment?: {
    kind: 'image' | 'audio';
    fileName: string;
    previewUrl?: string;
  };
}

interface AssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  userName: string;
  onChangeUserName: (name: string) => void;
  onCommitUserName?: (name: string) => void;
  baseMonthlyBudget: number;
  movements: MovementItem[];
  messages: AssistantChatMessage[];
  onAddMessage: (message: AssistantChatMessage) => void;
  onRegisterExpense: (
    expense: Omit<MovementItem, 'id' | 'createdOrder' | 'type'>
  ) => void;
}

interface ServerFunctionCall {
  name?: string;
  args?: Record<string, unknown>;
}

interface AssistantApiResponse {
  text?: string;
  functionCalls?: ServerFunctionCall[];
  modelUsed?: string;
  transcript?: string;
  error?: string;
  status?: number;
}

const SUGGESTION_PROMPTS = [
  'Gasté 25.000 en almuerzo hoy',
  '¿Me alcanza para unos tenis de $200.000?',
  '¿Cuánto saldo disponible tengo hoy?',
];

function normalizeCategory(raw: unknown): ExpenseCategory {
  const text = String(raw ?? '').trim().toLowerCase();
  const exact = CATEGORY_ORDER.find((c) => c.toLowerCase() === text);
  if (exact) return exact;

  if (
    text.includes('aliment') ||
    text.includes('comida') ||
    text.includes('restaur')
  ) {
    return 'Alimentación';
  }
  if (
    text.includes('transp') ||
    text.includes('taxi') ||
    text.includes('bus')
  ) {
    return 'Transporte';
  }
  if (
    text.includes('servic') ||
    text.includes('luz') ||
    text.includes('agua')
  ) {
    return 'Servicios públicos';
  }
  if (text.includes('ropa') || text.includes('compra')) {
    return 'Ropa y compras personales';
  }
  if (
    text.includes('entreten') ||
    text.includes('ocio') ||
    text.includes('cine')
  ) {
    return 'Entretenimiento y ocio';
  }
  return 'Alimentación';
}

function mapServerErrorMessage(status: number, serverError?: string): string {
  const raw = (serverError ?? '').trim();
  const lower = raw.toLowerCase();

  if (
    status === 503 ||
    lower.includes('503') ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('overloaded')
  ) {
    return 'El asistente está muy solicitado en este momento. Por favor, intenta de nuevo en un minuto.';
  }

  if (
    status === 429 ||
    lower.includes('429') ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota')
  ) {
    return 'He alcanzado mi límite de mensajes por ahora. Intenta de nuevo más tarde.';
  }

  return raw || `Error del servidor (código ${status}).`;
}

function readBlobAsBase64(blob: Blob): Promise<{ base64: string; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      const commaIdx = dataUrl.indexOf(',');
      const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
      resolve({ base64, dataUrl });
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    reader.readAsDataURL(blob);
  });
}

export function AssistantDrawer({
  isOpen,
  onClose,
  userName,
  onChangeUserName,
  onCommitUserName,
  baseMonthlyBudget,
  movements,
  messages,
  onAddMessage,
  onRegisterExpense,
}: AssistantDrawerProps) {
  const [inputValue, setInputValue] = useState('');
  const [pendingAttachment, setPendingAttachment] =
    useState<AssistantAttachmentPreview | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const handleImageFileSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setMediaNotice(null);
    if (!file.type.startsWith('image/')) {
      setMediaNotice('Selecciona un archivo de imagen válido (JPG, PNG o WebP).');
      return;
    }

    try {
      const { base64, dataUrl } = await readBlobAsBase64(file);
      setPendingAttachment({
        kind: 'image',
        mimeType: file.type,
        data: base64,
        fileName: file.name,
        previewUrl: dataUrl,
      });
    } catch {
      setMediaNotice('No se pudo cargar la imagen seleccionada.');
    }
  };

  const handleAudioFileSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setMediaNotice(null);
    if (!file.type.startsWith('audio/')) {
      setMediaNotice('Selecciona un archivo de audio válido (MP3, WAV, M4A o WebM).');
      return;
    }

    try {
      const { base64, dataUrl } = await readBlobAsBase64(file);
      setPendingAttachment({
        kind: 'audio',
        mimeType: file.type || 'audio/mpeg',
        data: base64,
        fileName: file.name,
        previewUrl: dataUrl,
      });
    } catch {
      setMediaNotice('No se pudo cargar el archivo de audio.');
    }
  };

  const stopRecording = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== 'inactive'
    ) {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const startRecording = async () => {
    setMediaNotice(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMediaNotice(
        'Tu navegador no soporta grabación de audio directa. Puedes subir una nota de voz.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recordedChunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const finalMime = recorder.mimeType || 'audio/webm';
        const blob = new Blob(recordedChunksRef.current, { type: finalMime });
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;

        if (blob.size > 0) {
          const { base64, dataUrl } = await readBlobAsBase64(blob);
          setPendingAttachment({
            kind: 'audio',
            mimeType: finalMime,
            data: base64,
            fileName: `Nota de voz (${recordingSeconds || 1}s)`,
            previewUrl: dataUrl,
          });
        }
      };

      mediaRecorderRef.current = recorder;
      setRecordingSeconds(0);
      setIsRecording(true);
      recorder.start();

      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setIsRecording(false);
      setMediaNotice(
        'No se pudo acceder al micrófono. Verifica los permisos o carga un archivo de audio.'
      );
    }
  };

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    const attachmentToSend = pendingAttachment;

    if ((!trimmed && !attachmentToSend) || isLoading || isRecording) return;

    const displayUserText =
      trimmed ||
      (attachmentToSend?.kind === 'image'
        ? 'Adjunté una imagen de gasto para analizar.'
        : 'Adjunté una nota de voz para registrar un gasto.');

    const userMsg: AssistantChatMessage = {
      id: `msg-user-${Date.now()}`,
      role: 'user',
      text: displayUserText,
      attachment: attachmentToSend
        ? {
            kind: attachmentToSend.kind,
            fileName: attachmentToSend.fileName,
            previewUrl: attachmentToSend.previewUrl,
          }
        : undefined,
    };

    const historyForApi = messages
      .filter((m) => !m.isError)
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    onAddMessage(userMsg);
    setInputValue('');
    setPendingAttachment(null);
    setMediaNotice(null);
    setIsLoading(true);

    try {
      const summary = getBudgetSummary(movements, baseMonthlyBudget);
      const recentMovements = sortMovementsChronologicalDesc(movements)
        .slice(0, 6)
        .map((m) => ({
          type: m.type,
          description: m.description,
          category: m.category,
          amount: m.amount,
          date: m.isoDate,
        }));

      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyForApi,
          attachment: attachmentToSend
            ? {
                kind: attachmentToSend.kind,
                mimeType: attachmentToSend.mimeType,
                data: attachmentToSend.data,
                fileName: attachmentToSend.fileName,
              }
            : undefined,
          budgetContext: {
            userName: userName.trim() || 'Usuario',
            currentDate: CURRENT_ISO_DATE,
            monthlyBudget: summary.monthlyBudget,
            totalSpent: summary.totalSpent,
            availableBalance: summary.availableBalance,
            totalIncomeAdded: summary.totalIncomeAdded,
            recentMovements,
          },
        }),
      });

      let data: AssistantApiResponse = {};
      try {
        data = (await response.json()) as AssistantApiResponse;
      } catch {
        data = {};
      }

      if (!response.ok) {
        const friendlyError = mapServerErrorMessage(
          data.status ?? response.status,
          data.error
        );
        onAddMessage({
          id: `msg-err-${Date.now()}`,
          role: 'assistant',
          text: friendlyError,
          isError: true,
        });
        return;
      }

      let registeredConfirmation: RegisteredExpenseConfirmation | undefined;

      const registerCall = data.functionCalls?.find(
        (call) => call.name === 'registerExpense'
      );

      if (registerCall && registerCall.args) {
        const rawAmount = Number(registerCall.args.amount);
        const amount =
          Number.isFinite(rawAmount) && rawAmount > 0 ? Math.round(rawAmount) : 0;
        const rawDate = String(registerCall.args.date ?? CURRENT_ISO_DATE).trim();
        const isoDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
          ? rawDate
          : CURRENT_ISO_DATE;
        const dayNum = Math.min(
          30,
          Math.max(1, Number(isoDate.split('-')[2]) || 29)
        );
        const description =
          String(registerCall.args.description ?? 'Gasto registrado').trim() ||
          'Gasto registrado';
        const category = normalizeCategory(registerCall.args.category);

        if (amount > 0) {
          onRegisterExpense({
            day: dayNum,
            isoDate,
            dateLabel: formatIsoDateLabel(isoDate),
            description,
            category,
            amount,
          });

          registeredConfirmation = {
            amount,
            date: isoDate,
            description,
            category,
          };
        }
      }

      onAddMessage({
        id: `msg-bot-${Date.now()}`,
        role: 'assistant',
        text: data.text || 'Listo, he procesado tu solicitud.',
        registeredExpense: registeredConfirmation,
        modelUsed: data.modelUsed,
        transcript: data.transcript,
      });
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : 'No fue posible conectar con el servidor del asistente.';
      onAddMessage({
        id: `msg-err-${Date.now()}`,
        role: 'assistant',
        text: msg,
        isError: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(inputValue);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/55 backdrop-blur-xs"
            aria-hidden="true"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Asistente financiero inteligente"
            className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-md glass-shell border-l border-white/15 flex flex-col"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#5B3DF5] flex items-center justify-center shadow-md shadow-[#5B3DF5]/40 shrink-0">
                  <Bot className="w-5 h-5 text-white" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-sm font-semibold text-white truncate">
                    Asistente Financiero
                  </h2>
                  <p className="text-[11px] text-slate-300 truncate">
                    Texto, recibos en imagen o notas de voz
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar asistente"
                className="w-8 h-8 rounded-full glass-subtile flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Dynamic User Name Context Bar */}
            <div className="px-5 py-2.5 border-b border-white/10 bg-white/[0.02] flex items-center justify-between gap-2">
              <label
                htmlFor="assistant-user-name"
                className="flex items-center gap-1.5 text-[11px] text-slate-300 shrink-0"
              >
                <User className="w-3.5 h-3.5 text-violet-300" aria-hidden="true" />
                <span>Tu nombre:</span>
              </label>
              <input
                id="assistant-user-name"
                type="text"
                maxLength={40}
                value={userName}
                onChange={(e) => onChangeUserName(e.target.value)}
                onBlur={(e) => onCommitUserName?.(e.target.value)}
                placeholder="Escribe tu nombre..."
                className="flex-1 max-w-[200px] px-2.5 py-1 rounded-lg glass-subtile text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B3DF5]"
              />
            </div>

            {/* Message Thread */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {messages.length === 0 && (
                <div className="glass-subtile rounded-2xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-medium text-violet-300">
                    <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Registra gastos con texto, foto o voz</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Envíame una frase como{' '}
                    <span className="text-white font-medium">
                      &ldquo;Gasté 500 en comida hoy&rdquo;
                    </span>
                    , sube la foto de un ticket o graba una nota de voz.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {SUGGESTION_PROMPTS.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => void sendMessage(suggestion)}
                        className="px-3 py-1.5 rounded-lg glass-strip hover:bg-white/10 text-[11px] text-slate-200 transition-colors cursor-pointer text-left"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#5B3DF5] text-white shadow-md shadow-[#5B3DF5]/30'
                        : msg.isError
                        ? 'bg-rose-500/15 border border-rose-400/35 text-rose-100'
                        : 'glass-subtile text-slate-100'
                    }`}
                  >
                    {msg.attachment && (
                      <div className="mb-2">
                        {msg.attachment.kind === 'image' &&
                        msg.attachment.previewUrl ? (
                          <img
                            src={msg.attachment.previewUrl}
                            alt={msg.attachment.fileName}
                            className="max-h-40 rounded-xl object-cover border border-white/15"
                          />
                        ) : (
                          <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white/15 text-[11px]">
                            <FileAudio className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{msg.attachment.fileName}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {msg.transcript && (
                      <div className="mb-2 pb-2 border-b border-white/10 text-[11px] text-cyan-200">
                        <span className="font-semibold">Transcripción:</span>{' '}
                        &ldquo;{msg.transcript}&rdquo;
                      </div>
                    )}

                    {msg.isError && (
                      <div className="flex items-center gap-1.5 text-rose-300 font-semibold mb-1">
                        <AlertCircle
                          className="w-3.5 h-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>No se pudo completar la consulta</span>
                      </div>
                    )}

                    <p className="whitespace-pre-line">{msg.text}</p>

                    {msg.registeredExpense && (
                      <div className="mt-2.5 pt-2.5 border-t border-emerald-400/25 flex items-start gap-2 text-emerald-200">
                        <CheckCircle2
                          className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-emerald-300">
                            Gasto registrado en tu presupuesto
                          </p>
                          <p className="text-[11px] text-emerald-100/90 mt-0.5 font-mono tabular-nums">
                            {formatCOP(msg.registeredExpense.amount)} ·{' '}
                            {msg.registeredExpense.description}
                          </p>
                          <p className="text-[11px] text-emerald-200/80">
                            {msg.registeredExpense.category} ·{' '}
                            {msg.registeredExpense.date}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {isLoading && (
                <div className="flex items-start">
                  <div className="glass-subtile rounded-2xl px-4 py-3 flex items-center gap-2 text-xs text-slate-300">
                    <span>Escribiendo</span>
                    <span className="inline-flex items-center gap-1" aria-hidden="true">
                      <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-bounce [animation-delay:-0.3s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-bounce [animation-delay:-0.15s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-bounce" />
                    </span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Attachment & Recording Preview Area */}
            {(pendingAttachment || isRecording || mediaNotice) && (
              <div className="px-4 pt-3 pb-1 border-t border-white/10 space-y-2">
                {mediaNotice && (
                  <p className="text-[11px] text-amber-300" role="alert">
                    {mediaNotice}
                  </p>
                )}

                {isRecording && (
                  <div className="glass-subtile rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-rose-300">
                      <Mic className="w-4 h-4 animate-pulse shrink-0" aria-hidden="true" />
                      <span className="font-mono tabular-nums">
                        Grabando nota de voz ({recordingSeconds}s)...
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={stopRecording}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/25 text-rose-200 hover:bg-rose-500/40 text-[11px] font-medium cursor-pointer"
                    >
                      <Square className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>Detener</span>
                    </button>
                  </div>
                )}

                {pendingAttachment && (
                  <div className="glass-subtile rounded-xl p-2.5 flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {pendingAttachment.kind === 'image' &&
                      pendingAttachment.previewUrl ? (
                        <img
                          src={pendingAttachment.previewUrl}
                          alt={pendingAttachment.fileName}
                          className="w-10 h-10 rounded-lg object-cover border border-white/15 shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
                          <FileAudio className="w-4 h-4" aria-hidden="true" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-white truncate">
                          {pendingAttachment.fileName}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {pendingAttachment.kind === 'image'
                            ? 'Imagen lista para analizar'
                            : 'Audio listo para transcribir'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPendingAttachment(null)}
                      aria-label="Quitar archivo adjunto"
                      className="w-7 h-7 rounded-full glass-strip flex items-center justify-center text-slate-300 hover:text-white cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Hidden File Inputs for Image & Audio */}
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleImageFileSelected(e)}
              className="hidden"
            />
            <input
              ref={audioInputRef}
              type="file"
              accept="audio/*"
              onChange={(e) => void handleAudioFileSelected(e)}
              className="hidden"
            />

            {/* Composer */}
            <form
              onSubmit={handleSubmit}
              className="p-4 border-t border-white/10 flex items-center gap-2"
            >
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                disabled={isLoading || isRecording}
                title="Subir ticket, recibo o captura"
                aria-label="Subir imagen de ticket o recibo"
                className="h-10 w-10 rounded-xl glass-subtile hover:bg-white/10 text-slate-200 hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50 shrink-0"
              >
                <ImagePlus className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => audioInputRef.current?.click()}
                disabled={isLoading || isRecording}
                title="Cargar nota de voz"
                aria-label="Cargar archivo de audio"
                className="h-10 w-10 rounded-xl glass-subtile hover:bg-white/10 text-slate-200 hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50 shrink-0"
              >
                <FileAudio className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={isRecording ? stopRecording : () => void startRecording()}
                disabled={isLoading}
                title={isRecording ? 'Detener grabación' : 'Grabar nota de voz'}
                aria-label={
                  isRecording ? 'Detener grabación de voz' : 'Grabar nota de voz'
                }
                className={`h-10 w-10 rounded-xl inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50 shrink-0 ${
                  isRecording
                    ? 'bg-rose-500 text-white shadow-md shadow-rose-500/35'
                    : 'glass-subtile hover:bg-white/10 text-slate-200 hover:text-white'
                }`}
              >
                {isRecording ? (
                  <Square className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Mic className="w-4 h-4" aria-hidden="true" />
                )}
              </button>

              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Escribe, sube recibo o graba..."
                aria-label="Mensaje para el asistente financiero"
                disabled={isLoading}
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl glass-subtile text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B3DF5] disabled:opacity-60"
              />

              <button
                type="submit"
                disabled={
                  isLoading ||
                  isRecording ||
                  (!inputValue.trim() && !pendingAttachment)
                }
                aria-label="Enviar mensaje"
                className="h-10 px-3.5 rounded-xl bg-[#5B3DF5] hover:bg-[#6d52ff] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-md shadow-[#5B3DF5]/35 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </form>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
