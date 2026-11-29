import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { GoogleGenAI } from "@google/genai";

const MODELS = ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-3-flash-preview"];

export interface ExtractedPageContent {
  soap: string | null;
  receita: string | null;
  texto_estruturado: string | null;
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const body = (await request.json().catch(() => ({}))) as {
      imagePath?: string;
    };
    const imagePath = (body.imagePath || "").trim();

    if (!imagePath || imagePath.includes("..")) {
      return NextResponse.json({ error: "Caminho de imagem inválido." }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "GEMINI_API_KEY não configurada." }, { status: 500 });
    }

    const { data: blob, error: dlError } = await supabase.storage
      .from("paginas-webp")
      .download(imagePath);

    if (dlError || !blob) {
      return NextResponse.json(
        { error: "Não foi possível ler a imagem da página." },
        { status: 404 }
      );
    }

    const base64 = Buffer.from(await blob.arrayBuffer()).toString("base64");
    const ai = new GoogleGenAI({ apiKey });

    const prompt = `Você é um transcriber clínico de alta precisão.
Extraia o conteúdo textual EXATO (verbatim, sem inventar e sem resumir doses) desta página de manual médico para que o médico possa selecionar e copiar para o prontuário eletrônico.

Retorne EXCLUSIVAMENTE um JSON válido com esta estrutura:
{
  "soap": "Se a página tiver um quadro 'MÉTODO SOAP' (Subjetivo, Objetivo, Avaliação, Plano), transcreva EXATAMENTE neste formato limpo para colar no prontuário:\\nS: ...\\nO: ...\\nA: ...\\nP: ...\\nCaso não haja SOAP na página, retorne null.",
  "receita": "Se a página tiver 'EXEMPLO DE RECEITA MÉDICA' ou prescrição/opções de antibióticos com doses, transcreva EXATAMENTE (verbatim) incluindo via de administração, medicamentos, doses, quantidades, posologia e orientações ao paciente. Caso não haja, retorne null.",
  "texto_estruturado": "Se houver tabelas de doses, critérios ou orientações clínicas fora do SOAP/Receita, transcreva de forma limpa e organizada para seleção e cópia. Caso não haja conteúdo extra relevante, retorne null."
}`;

    let rawText = "";
    let lastErr: unknown;
    for (const model of MODELS) {
      try {
        const resp = await ai.models.generateContent({
          model,
          contents: [
            {
              inlineData: {
                mimeType: "image/webp",
                data: base64,
              },
            },
            prompt,
          ],
          config: {
            temperature: 0.05,
            responseMimeType: "application/json",
          },
        });
        rawText = (resp.text || "").trim();
        if (rawText) break;
      } catch (err) {
        lastErr = err;
      }
    }

    if (!rawText) {
      throw lastErr instanceof Error ? lastErr : new Error("Falha ao extrair texto.");
    }

    const cleaned = rawText
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
    const parsed = JSON.parse(cleaned) as Partial<ExtractedPageContent>;

    return NextResponse.json({
      extracted: {
        soap: parsed.soap ? String(parsed.soap).trim() : null,
        receita: parsed.receita ? String(parsed.receita).trim() : null,
        texto_estruturado: parsed.texto_estruturado
          ? String(parsed.texto_estruturado).trim()
          : null,
      },
    });
  } catch (err) {
    console.error("[extract-page] Erro:", err);
    return NextResponse.json(
      { error: "Erro ao extrair texto/SOAP da página." },
      { status: 500 }
    );
  }
}
