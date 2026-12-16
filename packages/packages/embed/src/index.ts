/**
 * @rendercraft/embed — Zero-dependency iframe + postMessage SDK for embedding
 * RenderStamp Visual Studio & Template Editor inside third-party SaaS apps.
 */

export type EmbedEventType = "ready" | "saved" | "rendered" | "error";

export interface EmbedOptions {
  /** DOM element or CSS selector where the editor iframe will be mounted. */
  container: HTMLElement | string;
  /** RenderStamp template ID or "new" to start a blank/visual template. */
  templateId?: string;
  /** Optional RenderStamp origin (defaults to "https://renderstamp.com"). */
  baseUrl?: string;
  /** Optional initial mode ("visual" or "code"). */
  mode?: "visual" | "code";
  /** Optional iframe height (defaults to "100%"). */
  height?: string;
}

export class RenderStampEmbed {
  private iframe: HTMLIFrameElement | null = null;
  private readonly origin: string;
  private readonly listeners = new Map<EmbedEventType, Set<(payload: unknown) => void>>();
  private readonly onMessageBound: (event: MessageEvent) => void;

  constructor(private readonly options: EmbedOptions) {
    this.origin = new URL(options.baseUrl ?? "https://renderstamp.com").origin;
    this.onMessageBound = this.handleMessage.bind(this);
    this.mount();
  }

  private mount(): void {
    const target =
      typeof this.options.container === "string"
        ? document.querySelector<HTMLElement>(this.options.container)
        : this.options.container;
    if (!target) {
      throw new Error("RenderStampEmbed: target container element not found.");
    }
    const tpl = this.options.templateId ? encodeURIComponent(this.options.templateId) : "new";
    const qs = new URLSearchParams({ embed: "1", origin: window.location.origin });
    if (this.options.mode === "visual") qs.set("visual", "1");

    const iframe = document.createElement("iframe");
    iframe.src = `${this.origin}/app/editor/${tpl}?${qs.toString()}`;
    iframe.style.width = "100%";
    iframe.style.height = this.options.height ?? "100%";
    iframe.style.border = "0";
    iframe.title = "RenderStamp Studio Embed";
    target.innerHTML = "";
    target.appendChild(iframe);
    this.iframe = iframe;
    window.addEventListener("message", this.onMessageBound);
  }

  private handleMessage(event: MessageEvent): void {
    if (
      event.origin !== this.origin ||
      (this.iframe?.contentWindow && event.source !== this.iframe.contentWindow) ||
      typeof event.data !== "object" ||
      event.data === null
    ) {
      return;
    }
    const data = event.data as { type?: string; payload?: unknown };
    if (typeof data.type !== "string" || !data.type.startsWith("renderstamp:")) return;
    const evt = data.type.slice("renderstamp:".length) as EmbedEventType;
    this.listeners.get(evt)?.forEach((fn) => fn(data.payload));
  }

  on(event: EmbedEventType, handler: (payload: unknown) => void): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(handler);
    return () => {
      set?.delete(handler);
    };
  }

  setData(data: Record<string, unknown>): void {
    this.iframe?.contentWindow?.postMessage({ type: "renderstamp:set_data", payload: data }, this.origin);
  }

  destroy(): void {
    window.removeEventListener("message", this.onMessageBound);
    this.listeners.clear();
    this.iframe?.remove();
    this.iframe = null;
  }
}
