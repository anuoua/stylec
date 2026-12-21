import { compile } from "@stylec/compiler";
import type {
  CloseProjectParams,
  InitializeParams,
  InitializeResult,
  MapperDiagnostic,
  OpenProjectParams,
  OpenProjectResult,
  TransformParams,
  TransformResult,
} from "./protocol.js";

export interface ProjectState {
  configFileName: string;
  projectHandle: string;
  options: Record<string, unknown>;
  compilerOptions: Record<string, unknown>;
  lastResults: Map<string, string>;
}

export interface ContentMapper {
  initialize(params: InitializeParams): InitializeResult;
  openProject(params: OpenProjectParams): OpenProjectResult;
  transform(params: TransformParams): TransformResult;
  closeProject(params: CloseProjectParams): null;
}

const DIAGNOSTIC_SOURCE = "stylec";
const CSS_PARSE_ERROR_CODE = 1001;
const UNEXPECTED_ERROR_CODE = 2000;

let emptyModule: string | undefined;

function getEmptyModule(): string {
  emptyModule ??= compile("", { format: "ts" }).code;
  return emptyModule;
}

function lineColToOffset(text: string, line: number, column: number): number {
  let currentLine = 1;
  let offset = 0;
  while (currentLine < line && offset < text.length) {
    if (text.charCodeAt(offset) === 10) currentLine++;
    offset++;
  }
  return Math.min(text.length, offset + Math.max(0, column - 1));
}

interface PostcssErrorLike {
  name?: string;
  reason?: string;
  message?: string;
  line?: number;
  column?: number;
  endLine?: number;
  endColumn?: number;
}

function errorToDiagnostic(error: unknown, content: string): MapperDiagnostic {
  const err = error as PostcssErrorLike;
  const reason = err.reason ?? err.message ?? String(error);
  const line = typeof err.line === "number" ? err.line : undefined;
  const column = typeof err.column === "number" ? err.column : undefined;
  const start =
    line !== undefined && column !== undefined ? lineColToOffset(content, line, column) : 0;
  let length = 1;
  if (
    line !== undefined &&
    column !== undefined &&
    typeof err.endLine === "number" &&
    typeof err.endColumn === "number"
  ) {
    const end = lineColToOffset(content, err.endLine, err.endColumn);
    if (end > start) length = end - start;
  }
  if (start >= content.length) length = 0;
  return {
    messageText: `CSS syntax error: ${reason.replace(/\.$/, "")}.`,
    start,
    length,
    code: err.name === "CssSyntaxError" ? CSS_PARSE_ERROR_CODE : UNEXPECTED_ERROR_CODE,
  };
}

function transformSource(
  content: string,
  fileName: string,
  project: ProjectState,
): TransformResult {
  try {
    const result = compile(content, { format: "ts" });
    project.lastResults.set(fileName, result.code);
    return {
      text: result.code,
      extension: ".ts",
      mappings: result.spanMappings,
    };
  } catch (error) {
    // Keep the last known exports while the file can't be compiled, for example while typing.
    // The mappings are dropped because they point at offsets in outdated content.
    return {
      text: project.lastResults.get(fileName) ?? getEmptyModule(),
      extension: ".ts",
      mappings: [],
      diagnostics: [errorToDiagnostic(error, content)],
    };
  }
}

export function createMapper(): ContentMapper {
  const projects = new Map<string, ProjectState>();

  function openProject(params: OpenProjectParams): OpenProjectResult {
    projects.set(params.projectHandle, {
      configFileName: params.configFileName,
      projectHandle: params.projectHandle,
      options: params.options ?? {},
      compilerOptions: params.compilerOptions ?? {},
      lastResults: new Map(),
    });
    return {};
  }

  return {
    initialize(_params: InitializeParams): InitializeResult {
      return {
        positionEncoding: "utf-16",
        diagnosticSource: DIAGNOSTIC_SOURCE,
      };
    },

    openProject,

    transform(params: TransformParams): TransformResult {
      let project = projects.get(params.projectHandle);
      if (!project) {
        openProject({
          configFileName: "",
          projectHandle: params.projectHandle,
          compilerOptions: {},
        });
        project = projects.get(params.projectHandle)!;
      }
      return transformSource(params.content, params.fileName, project);
    },

    closeProject(params: CloseProjectParams): null {
      projects.delete(params.projectHandle);
      return null;
    },
  };
}
