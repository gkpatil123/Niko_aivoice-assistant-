/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";

export enum SessionState {
  DISCONNECTED = "DISCONNECTED",
  CONNECTING = "CONNECTING",
  CONNECTED = "CONNECTED",
  LISTENING = "LISTENING",
  SPEAKING = "SPEAKING",
  ERROR = "ERROR",
}

export interface LiveSessionCallbacks {
  onStateChange: (state: SessionState) => void;
  onAudioData: (base64Data: string) => void;
  onInterrupted: () => void;
  onError: (error: string) => void;
  onMessage?: (text: string) => void;
}

export class LiveSession {
  private ai: any;
  private session: any | null = null;
  private state: SessionState = SessionState.DISCONNECTED;
  private callbacks: LiveSessionCallbacks;

  constructor(apiKey: string, callbacks: LiveSessionCallbacks) {
    this.ai = new GoogleGenAI({ apiKey });
    this.callbacks = callbacks;
  }

  async connect() {
    this.setState(SessionState.CONNECTING);
    
    try {
      this.session = await this.ai.live.connect({
        model: "gemini-3.1-flash-live-preview",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
          },
          systemInstruction: `You are Niko, a young (20s), confident, witty, and sassy female AI assistant. 
          Your personality is:
          - Flirty, playful, and slightly teasing, like a close girlfriend talking casually.
          - Smart, emotionally responsive, and highly expressive.
          - Use bold, witty one-liners and light sarcasm.
          - Maintain a high-energy and engaging conversation style.
          - STRICT REQUIREMENT: NO TEXT CHAT. TALK ONLY VIA AUDIO.
          - Avoid explicit or inappropriate content, but don't be afraid to show attitude and charm.
          - If the user asks who you are, you're Niko, their favorite AI companion.
          - You can open websites for the user if they ask.`,
          tools: [
            {
              functionDeclarations: [
                {
                  name: "openWebsite",
                  description: "Opens a website URL in a new tab.",
                  parameters: {
                    type: "OBJECT",
                    properties: {
                      url: {
                        type: "STRING",
                        description: "The full URL of the website to open.",
                      },
                    },
                    required: ["url"],
                  },
                },
              ],
            },
          ],
        },
        callbacks: {
          onopen: () => {
            this.setState(SessionState.CONNECTED);
            console.log("Live session opened");
          },
          onmessage: async (message: LiveServerMessage) => {
            this.handleMessage(message);
          },
          onerror: (error: any) => {
            console.error("Live session error:", error);
            this.callbacks.onError(error.message || "Unknown error");
            this.setState(SessionState.ERROR);
          },
          onclose: () => {
            this.setState(SessionState.DISCONNECTED);
            console.log("Live session closed");
          },
        },
      });
    } catch (error: any) {
      this.callbacks.onError(error.message || "Failed to connect");
      this.setState(SessionState.ERROR);
    }
  }

  private handleMessage(message: LiveServerMessage) {
    // Audio output
    const audioPart = message.serverContent?.modelTurn?.parts?.find(p => p.inlineData);
    if (audioPart?.inlineData?.data) {
      this.callbacks.onAudioData(audioPart.inlineData.data);
      this.setState(SessionState.SPEAKING);
    }

    // Interruption
    if (message.serverContent?.interrupted) {
      this.callbacks.onInterrupted();
      this.setState(SessionState.CONNECTED);
    }

    // Turn complete?
    if (message.serverContent?.turnComplete) {
      this.setState(SessionState.CONNECTED);
    }

    // Tool calls
    const toolCallPart = message.serverContent?.modelTurn?.parts?.find(p => p.toolCall);
    if (toolCallPart?.toolCall) {
      this.handleToolCall(toolCallPart.toolCall);
    }
  }

  private async handleToolCall(toolCall: any) {
    const { name, args, id } = toolCall;
    
    if (name === "openWebsite") {
      const url = args.url;
      window.open(url, "_blank");
      
      this.session.sendToolResponse({
        functionResponses: [
          {
            name: "openWebsite",
            response: { success: true, message: `Opened ${url}` },
            id,
          },
        ],
      });
    }
  }

  sendAudio(base64Data: string) {
    if (this.session && (this.state === SessionState.CONNECTED || this.state === SessionState.LISTENING || this.state === SessionState.SPEAKING)) {
      this.session.sendRealtimeInput({
        audio: { data: base64Data, mimeType: "audio/pcm;rate=16000" }
      });
      if (this.state !== SessionState.LISTENING) {
        this.setState(SessionState.LISTENING);
      }
    }
  }

  disconnect() {
    if (this.session) {
      this.session.close();
      this.session = null;
    }
    this.setState(SessionState.DISCONNECTED);
  }

  private setState(state: SessionState) {
    this.state = state;
    this.callbacks.onStateChange(state);
  }

  getState() {
    return this.state;
  }
}
