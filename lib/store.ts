"use client";

import { create } from "zustand";
import type {
  EmergencyAlert,
  GuardResult,
  InstructionFields,
  TeachBackQuestion,
  TeachBackResult,
} from "./schemas";

export type PipelineStep =
  | "idle"
  | "extract"
  | "translate"
  | "verify"
  | "patient"
  | "teachback";

export interface HealSpeakState {
  // Patient intake state
  patientComplaintMl: string;
  patientComplaintEn: string;

  // Doctor input & pipeline state
  sourceLang: "en" | "kn";
  rawInput: string;
  redactedText: string;
  redactedItems: string[];
  fieldsOriginal: InstructionFields | null;
  malayalamText: string;
  backTranslation: string;
  fieldsBack: InstructionFields | null;
  guard: GuardResult | null;
  doctorOverride: boolean;
  mockMode: boolean;
  currentStep: PipelineStep;

  // Teach-back state
  teachBackQuestions: TeachBackQuestion[];
  teachBackResults: TeachBackResult[];

  // Noise & confidence tracking
  lastVoiceConfidence: number | null;
  lowConfidenceCount: number;

  // Emergency state
  emergencyAlert: EmergencyAlert | null;

  // Actions
  setPatientComplaint: (ml: string, en: string) => void;
  setSourceLang: (lang: "en" | "kn") => void;
  setRawInput: (text: string) => void;
  setPipelineResult: (payload: {
    redacted: string;
    redactedItems: string[];
    fieldsOriginal: InstructionFields;
    malayalam: string;
    backTranslation: string;
    fieldsBack: InstructionFields;
    guard: GuardResult;
    mockMode: boolean;
  }) => void;
  setDoctorOverride: (override: boolean) => void;
  setTeachBackQuestions: (questions: TeachBackQuestion[]) => void;
  recordTeachBackResult: (result: TeachBackResult) => void;
  recordVoiceConfidence: (confidence: number) => void;
  setEmergencyAlert: (alert: EmergencyAlert | null) => void;
  setCurrentStep: (step: PipelineStep) => void;
  resetSession: () => void;
}

const CHANNEL_NAME = "healspeak-session-sync";

type SyncPayload = Partial<
  Pick<
    HealSpeakState,
    | "patientComplaintMl"
    | "patientComplaintEn"
    | "sourceLang"
    | "rawInput"
    | "redactedText"
    | "redactedItems"
    | "fieldsOriginal"
    | "malayalamText"
    | "backTranslation"
    | "fieldsBack"
    | "guard"
    | "doctorOverride"
    | "mockMode"
    | "currentStep"
    | "teachBackQuestions"
    | "teachBackResults"
    | "lastVoiceConfidence"
    | "lowConfidenceCount"
    | "emergencyAlert"
  >
>;

let channel: BroadcastChannel | null = null;
let isApplyingRemote = false;

function getChannel(): BroadcastChannel | null {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
    return null;
  }
  if (!channel) {
    channel = new BroadcastChannel(CHANNEL_NAME);
  }
  return channel;
}

function broadcastState(state: HealSpeakState) {
  if (isApplyingRemote) return;
  const ch = getChannel();
  if (!ch) return;
  const snapshot: SyncPayload = {
    patientComplaintMl: state.patientComplaintMl,
    patientComplaintEn: state.patientComplaintEn,
    sourceLang: state.sourceLang,
    rawInput: state.rawInput,
    redactedText: state.redactedText,
    redactedItems: state.redactedItems,
    fieldsOriginal: state.fieldsOriginal,
    malayalamText: state.malayalamText,
    backTranslation: state.backTranslation,
    fieldsBack: state.fieldsBack,
    guard: state.guard,
    doctorOverride: state.doctorOverride,
    mockMode: state.mockMode,
    currentStep: state.currentStep,
    teachBackQuestions: state.teachBackQuestions,
    teachBackResults: state.teachBackResults,
    lastVoiceConfidence: state.lastVoiceConfidence,
    lowConfidenceCount: state.lowConfidenceCount,
    emergencyAlert: state.emergencyAlert,
  };
  ch.postMessage(snapshot);
}

const initialState = {
  patientComplaintMl: "",
  patientComplaintEn: "",
  sourceLang: "en" as const,
  rawInput: "",
  redactedText: "",
  redactedItems: [] as string[],
  fieldsOriginal: null as InstructionFields | null,
  malayalamText: "",
  backTranslation: "",
  fieldsBack: null as InstructionFields | null,
  guard: null as GuardResult | null,
  doctorOverride: false,
  mockMode: false,
  currentStep: "idle" as PipelineStep,
  teachBackQuestions: [] as TeachBackQuestion[],
  teachBackResults: [] as TeachBackResult[],
  lastVoiceConfidence: null as number | null,
  lowConfidenceCount: 0,
  emergencyAlert: null as EmergencyAlert | null,
};

export const useHealSpeakStore = create<HealSpeakState>((set, get) => {
  const ch = getChannel();
  if (ch) {
    ch.onmessage = (event: MessageEvent<SyncPayload>) => {
      isApplyingRemote = true;
      try {
        set(event.data);
      } finally {
        isApplyingRemote = false;
      }
    };
  }

  const updateAndSync = (
    updater:
      | Partial<HealSpeakState>
      | ((state: HealSpeakState) => Partial<HealSpeakState>)
  ) => {
    set(updater);
    broadcastState(get());
  };

  return {
    ...initialState,
    setPatientComplaint: (patientComplaintMl, patientComplaintEn) =>
      updateAndSync({ patientComplaintMl, patientComplaintEn }),
    setSourceLang: (sourceLang) => updateAndSync({ sourceLang }),
    setRawInput: (rawInput) => updateAndSync({ rawInput }),
    setPipelineResult: (payload) =>
      updateAndSync({
        redactedText: payload.redacted,
        redactedItems: payload.redactedItems,
        fieldsOriginal: payload.fieldsOriginal,
        malayalamText: payload.malayalam,
        backTranslation: payload.backTranslation,
        fieldsBack: payload.fieldsBack,
        guard: payload.guard,
        mockMode: payload.mockMode,
        doctorOverride: false,
        teachBackQuestions: [],
        teachBackResults: [],
        currentStep: payload.guard.verified ? "patient" : "verify",
      }),
    setDoctorOverride: (doctorOverride) =>
      updateAndSync({
        doctorOverride,
        currentStep: doctorOverride ? "patient" : "verify",
      }),
    setTeachBackQuestions: (teachBackQuestions) =>
      updateAndSync({ teachBackQuestions }),
    recordTeachBackResult: (result) =>
      updateAndSync((state) => {
        const filtered = state.teachBackResults.filter(
          (r) => r.questionId !== result.questionId
        );
        return {
          teachBackResults: [...filtered, result],
          currentStep: "teachback",
        };
      }),
    recordVoiceConfidence: (confidence) =>
      updateAndSync((state) => ({
        lastVoiceConfidence: confidence,
        lowConfidenceCount:
          confidence < 0.6
            ? state.lowConfidenceCount + 1
            : state.lowConfidenceCount,
      })),
    setEmergencyAlert: (emergencyAlert) => updateAndSync({ emergencyAlert }),
    setCurrentStep: (currentStep) => updateAndSync({ currentStep }),
    resetSession: () => updateAndSync(initialState),
  };
});
