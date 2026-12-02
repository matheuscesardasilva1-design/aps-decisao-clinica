import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { embedClinicalText } from "@/lib/gemini";
import { groupManualTopics } from "@/lib/topic-grouping";
import type { FilterPillKey, SearchResultItem } from "@/types/clinical";

const ALLOWED_FILTERS: FilterPillKey[] = [
  "todos",
  "Adulto APS",
  "Obstetrícia / Pré-Natal",
  "Saúde da Criança / Puericultura",
  "PACK Porto Alegre",
  "Guias Rio de Janeiro",
  "TelessaúdeRS",
  "novidades",
  "receita",
];

export async function POST(request: NextRequest) {
  const startedAt = Date.now();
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
      query?: string;
      filter?: string;
      includeArchived?: boolean;
      limit?: number;
    };

    const queryText = (body.query || "").trim();
    const filter: FilterPillKey = ALLOWED_FILTERS.includes(body.filter as FilterPillKey)
      ? (body.filter as FilterPillKey)
      : "todos";
    const includeArchived = Boolean(body.includeArchived);
    const requestedLimit = Math.min(Math.max(Number(body.limit) || 40, 1), 400);

    let queryEmbedding: string | null = null;
    let semanticActive = false;

    if (queryText.length >= 2) {
      try {
        const vector = await embedClinicalText(queryText);
        queryEmbedding = `[${vector.join(",")}]`;
        semanticActive = true;
      } catch (err) {
        console.warn("[search] Embedding indisponível, usando FTS:", err);
      }
    }

    const { data, error } = await supabase.rpc("buscar_conhecimento_clinico_v2", {
      query_text: queryText,
      query_embedding: queryEmbedding,
      filtro_categoria: filter,
      incluir_arquivados: includeArchived,
      match_count: queryText ? 100 : 400,
    });

    if (error) {
      console.error("[search] Erro RPC:", error);
      return NextResponse.json(
        { error: "Erro ao executar busca clínica no banco de dados." },
        { status: 500 }
      );
    }

    const rawResults = (data || []) as SearchResultItem[];
    // Remove HTML/texto pesados da listagem para deixar busca e home instantâneas (~95% menor)
    const results = groupManualTopics(rawResults)
      .slice(0, requestedLimit)
      .map((item) => ({
        ...item,
        conteudo_html: null,
        texto_completo: null,
        referencias: null,
      }));

    return NextResponse.json({
      results,
      meta: {
        count: results.length,
        elapsedMs: Date.now() - startedAt,
        semanticActive,
      },
    });
  } catch (err) {
    console.error("[search] Erro inesperado:", err);
    return NextResponse.json(
      { error: "Erro interno ao processar a busca." },
      { status: 500 }
    );
  }
}
