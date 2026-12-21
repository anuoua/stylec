#!/usr/bin/env node
import {
  createMessageConnection,
  StreamMessageReader,
  StreamMessageWriter,
} from "vscode-jsonrpc/node";
import { createMapper } from "./mapper.js";
import type {
  CloseProjectParams,
  InitializeParams,
  OpenProjectParams,
  TransformParams,
} from "./protocol.js";

const mapper = createMapper();
const connection = createMessageConnection(
  new StreamMessageReader(process.stdin),
  new StreamMessageWriter(process.stdout),
);

connection.onRequest("initialize", (params: InitializeParams) => mapper.initialize(params));
connection.onRequest("openProject", (params: OpenProjectParams) => mapper.openProject(params));
connection.onRequest("transform", (params: TransformParams) => mapper.transform(params));
connection.onRequest("closeProject", (params: CloseProjectParams) => mapper.closeProject(params));

connection.listen();
