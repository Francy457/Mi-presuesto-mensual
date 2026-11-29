import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  type FunctionCall,
  type FunctionDeclaration,
  GoogleGenAI,
  type Part,
  Type,
} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const MODEL_CASCADE = [
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
] as const;

const TRANSCRIBE_CASCADE = [
  'gemini-3.5-transcribe',
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
] as const;

const registerExpenseDeclaration: FunctionDeclaration = {
  name: 'registerExpense',
  description:
    'Registra un gasto personal en el presupuesto mensual del usuario en pesos colombianos (COP).',
  parameters: {
    type: Type.OBJECT,
    properties: {
      amount: {
        type: Type.NUMBER,
        description:
          'Monto numérico positivo del gasto en COP, sin puntos ni símbolos (ej. 500 o 25000).',
      },
      date: {
        type: Type.STRING,
        description:
          'Fecha del gasto en formato YYYY-MM-DD (usa la fecha actual del contexto si el usuario dice hoy).',
      },
      description: {
        type: Type.STRING,
        description:
          'Descripción breve del gasto (ej. "Almuerzo", "Comida", "Transporte").',
      },
      category: {
        type: Type.STRING,
        description:
          'Categoría del gasto. Debe ser exactamente una de: "Alimentación", "Transporte", "Servicios públicos", "Ropa y compras personales", "Entretenimiento y ocio".',
      },
    },
    required: ['amount', 'date', 'description', 'category'],
  },
};

interface ChatHistoryMessage {
  role: 'user' | 'assistant';
  text: string;
}

interface AttachmentPayload {
  kind: 'image' | 'audio';
  mimeType: string;
  data: string;
  fileName?: string;
}

interface BudgetContextPayload {
  userName?: string;
  currentDate?: string;
  monthlyBudget?: number;
  totalSpent?: number;
  availableBalance?: number;
  totalIncomeAdded?: number;
  recentMovements?: Array<{
    type: string;
    description: string;
    category: string;
    amount: number;
    date: string;
  }>;
}

interface AssistantRequestBody {
  message?: string;
  history?: ChatHistoryMessage[];
  budgetContext?: BudgetContextPayload;
  attachment?: AttachmentPayload;
}

function parseErrorStatus(error: unknown): {
  status: number;
  message: string;
} {
  if (!error || typeof error !== 'object') {
    return { status: 500, message: String(error ?? 'Error desconocido') };
  }

  const errObj = error as {
    status?: number;
    statusCode?: number;
    code?: number | string;
    message?: string;
  };

  const rawMessage = errObj.message ?? 'Error al comunicarse con Gemini';

  let status = 500;
  if (typeof errObj.status === 'number') {
    status = errObj.status;
  } else if (typeof errObj.statusCode === 'number') {
    status = errObj.statusCode;
  } else if (typeof errObj.code === 'number') {
    status = errObj.code;
  } else if (
    rawMessage.includes('429') ||
    rawMessage.includes('RESOURCE_EXHAUSTED')
  ) {
    status = 429;
  } else if (
    rawMessage.includes('503') ||
    rawMessage.includes('UNAVAILABLE') ||
    rawMessage.toLowerCase().includes('high demand') ||
    rawMessage.toLowerCase().includes('overloaded')
  ) {
    status = 503;
  } else if (
    rawMessage.includes('404') ||
    rawMessage.includes('NOT_FOUND')
  ) {
    status = 404;
  } else if (
    rawMessage.includes('403') ||
    rawMessage.includes('PERMISSION_DENIED')
  ) {
    status = 403;
  } else if (
    rawMessage.includes('400') ||
    rawMessage.includes('API_KEY_INVALID')
  ) {
    status = 400;
  }

  return { status, message: rawMessage };
}

function isCascadeableError(status: number): boolean {
  return status === 429 || status === 503 || status === 404;
}

function extractPartsFromResponse(
  candidates?: Array<{ content?: { parts?: Part[] } }>
): {
  text: string;
  functionCalls: FunctionCall[];
} {
  const parts = candidates?.[0]?.content?.parts ?? [];
  const textSegments: string[] = [];
  const functionCalls: FunctionCall[] = [];

  for (const part of parts) {
    if (typeof part.text === 'string' && part.text.trim().length > 0) {
      textSegments.push(part.text.trim());
    }
    if (part.functionCall && part.functionCall.name) {
      functionCalls.push(part.functionCall);
    }
  }

  return {
    text: textSegments.join('\n\n'),
    functionCalls,
  };
}

function formatBudgetCOP(val?: number): string {
  const num = Number(val ?? 0);
  return `$${Math.round(num)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')} COP`;
}

async function transcribeAudioAttachment(
  attachment: AttachmentPayload
): Promise<string> {
  const audioPart = {
    inlineData: {
      mimeType: attachment.mimeType,
      data: attachment.data,
    },
  };

  let lastError: unknown;
  for (const modelName of TRANSCRIBE_CASCADE) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: {
          parts: [
            audioPart,
            {
              text: 'Transcribe literalmente en español el audio recibido. Si no se escucha voz clara o es solo silencio/ruido, indícalo brevemente.',
            },
          ],
        },
      });
      const extracted = extractPartsFromResponse(
        response.candidates as
          | Array<{ content?: { parts?: Part[] } }>
          | undefined
      );
      return extracted.text || response.text || '';
    } catch (err) {
      lastError = err;
      const parsed = parseErrorStatus(err);
      if (isCascadeableError(parsed.status)) {
        console.warn(
          `[Audio Transcribe Cascade] Modelo ${modelName} falló con ${parsed.status}. Probando siguiente...`
        );
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.post('/api/assistant', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          status: 500,
          error:
            'Falta configurar GEMINI_API_KEY en el servidor (Settings > Secrets).',
        });
        return;
      }

      const body = (req.body ?? {}) as AssistantRequestBody;
      const userMessage =
        typeof body.message === 'string' ? body.message.trim() : '';
      const attachment = body.attachment;

      if (!userMessage && !attachment) {
        res.status(400).json({
          status: 400,
          error: 'Debes escribir un mensaje o adjuntar una imagen o audio.',
        });
        return;
      }

      const ctx = body.budgetContext ?? {};
      const currentDate = ctx.currentDate || '2026-11-29';
      const userName = (ctx.userName ?? '').trim() || 'Usuario';

      const recentText =
        Array.isArray(ctx.recentMovements) && ctx.recentMovements.length > 0
          ? ctx.recentMovements
              .slice(0, 6)
              .map(
                (m) =>
                  `- ${m.date} | ${
                    m.type === 'income' ? 'Ingreso' : 'Gasto'
                  }: ${m.description} (${m.category}) por ${formatBudgetCOP(
                    m.amount
                  )}`
              )
              .join('\n')
          : 'Sin movimientos registrados todavía en este mes.';

      const systemInstruction = [
        'Eres un asistente financiero personal amable, breve y experto integrado en "Mi Presupuesto Mensual" (Colombia, moneda COP).',
        `Nombre del usuario: ${userName}.`,
        `Fecha actual de referencia: ${currentDate}.`,
        'Contexto financiero actual del usuario:',
        `- Presupuesto mensual disponible (incluyendo ingresos): ${formatBudgetCOP(
          ctx.monthlyBudget
        )}`,
        `- Total gastado en el mes: ${formatBudgetCOP(ctx.totalSpent)}`,
        `- Saldo disponible actual: ${formatBudgetCOP(ctx.availableBalance)}`,
        `- Ingresos adicionales sumados: ${formatBudgetCOP(
          ctx.totalIncomeAdded
        )}`,
        `Últimos movimientos:\n${recentText}`,
        '',
        'Reglas de comportamiento:',
        '1. Sé breve, claro y cordial en español.',
        '2. Cuando el usuario indique que realizó un gasto (por ejemplo: "Gasté 500 en comida hoy", "Pagué 35.000 de taxi", "Compré camisa por 80 mil"), DEBES invocar la función registerExpense con amount (número positivo), date (YYYY-MM-DD, usando la fecha actual si dice "hoy"), description y una de las categorías válidas ("Alimentación", "Transporte", "Servicios públicos", "Ropa y compras personales", "Entretenimiento y ocio").',
        '3. Siempre acompaña o confirma los datos del gasto (monto, descripción, categoría y fecha) en tu respuesta al usuario.',
        '4. Si el usuario pregunta cuánto saldo le queda o cuánto ha gastado, responde usando exactamente las cifras del contexto financiero.',
        '',
        'Reglas adicionales para Imágenes, Audio y Contexto Dinámico:',
        '5. IMAGEN (ticket, recibo, captura de compra o apunte de gasto): Extrae únicamente monto, fecha y descripción visibles. Si la imagen es borrosa, falta algún dato o está dudoso, pregunta al usuario antes de guardar y NO llames a registerExpense ni inventes información.',
        '6. AUDIO (nota de voz transcrita): Analiza la transcripción para extraer monto, fecha y descripción. Si falta algún dato, solicita aclaración antes de guardar y NO inventes datos.',
        '7. VALIDACIÓN DE TEMA: Si la imagen o el audio no tiene que ver con gastos, compras, recibos o finanzas personales de Mi Presupuesto, indica claramente que no puedes procesarlo ni registrarlo.',
        `8. REGLAS DE REGISTRO Y CONSULTAS: Usa siempre la herramienta registerExpense solo cuando los datos estén confirmados. Al finalizar un registro, dirígete al usuario por su nombre (ej: "¡Listo, ${userName}! He guardado tu gasto..."). Para consultas de compras, compara el monto solicitado con el saldo disponible actual (${formatBudgetCOP(
          ctx.availableBalance
        )}).`,
      ].join('\n');

      let transcript: string | undefined;
      const currentTurnParts: Part[] = [];

      if (attachment?.kind === 'audio') {
        transcript = await transcribeAudioAttachment(attachment);
        const audioPromptText = [
          `Transcripción de la nota de voz del usuario: "${transcript}"`,
          userMessage ? `Mensaje adicional del usuario: ${userMessage}` : '',
        ]
          .filter(Boolean)
          .join('\n');
        currentTurnParts.push({ text: audioPromptText });
      } else if (attachment?.kind === 'image') {
        currentTurnParts.push({
          inlineData: {
            mimeType: attachment.mimeType,
            data: attachment.data,
          },
        });
        currentTurnParts.push({
          text:
            userMessage ||
            'Analiza esta imagen. Si es un ticket, recibo o apunte de gasto, extrae monto, fecha y descripción. Si falta un dato o está borroso, pregúntame sin inventar nada. Si no es un gasto, indícalo.',
        });
      } else {
        currentTurnParts.push({ text: userMessage });
      }

      const conversationContents = [
        ...(Array.isArray(body.history) ? body.history.slice(-8) : []).map(
          (item) => ({
            role: item.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: item.text }],
          })
        ),
        {
          role: 'user',
          parts: currentTurnParts,
        },
      ];

      let lastStatus = 500;
      let lastMessage =
        'No se pudo obtener respuesta de los modelos disponibles.';

      for (const modelName of MODEL_CASCADE) {
        try {
          const response = await ai.models.generateContent({
            model: modelName,
            contents: conversationContents,
            config: {
              systemInstruction,
              tools: [{ functionDeclarations: [registerExpenseDeclaration] }],
            },
          });

          const { text, functionCalls } = extractPartsFromResponse(
            response.candidates as
              | Array<{ content?: { parts?: Part[] } }>
              | undefined
          );

          let finalText = text;
          if (!finalText && functionCalls.length > 0) {
            const call = functionCalls[0];
            const args = (call.args ?? {}) as Record<string, unknown>;
            const amt = Number(args.amount ?? 0);
            const desc = String(args.description ?? 'Gasto');
            const cat = String(args.category ?? 'Alimentación');
            const dt = String(args.date ?? currentDate);
            finalText = `¡Listo, ${userName}! He guardado tu gasto de ${formatBudgetCOP(
              amt
            )} en "${desc}" (${cat}) para el ${dt}.`;
          }

          res.json({
            text: finalText || 'Listo, he procesado tu solicitud.',
            functionCalls,
            modelUsed: modelName,
            transcript,
          });
          return;
        } catch (err) {
          const parsed = parseErrorStatus(err);
          lastStatus = parsed.status;
          lastMessage = parsed.message;

          if (isCascadeableError(parsed.status)) {
            console.warn(
              `[Assistant Cascade] Modelo ${modelName} falló con ${parsed.status}. Probando siguiente modelo...`
            );
            continue;
          }

          res.status(parsed.status).json({
            status: parsed.status,
            error: parsed.message,
          });
          return;
        }
      }

      res.status(lastStatus).json({
        status: lastStatus,
        error: lastMessage,
      });
    } catch (unexpectedError) {
      const parsed = parseErrorStatus(unexpectedError);
      res.status(parsed.status).json({
        status: parsed.status,
        error: parsed.message,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
