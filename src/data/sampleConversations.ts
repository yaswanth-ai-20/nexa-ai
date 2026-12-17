import type { Conversation, LanguageCode, ToolId } from '@/src/types/nexa';

export const INITIAL_SAMPLE_CONVERSATIONS: Conversation[] = [
  {
    id: 'sample-shader-orb',
    title: 'Holographic Shader & Ring Kinematics',
    toolId: 'coding',
    language: 'en',
    updatedAt: '10:42',
    group: 'today',
    messages: [
      {
        id: 'm1',
        role: 'user',
        content:
          'How should we structure the GLSL Fresnel rim shader and damped state transitions for a 3D AI orb in React Three Fiber?',
        timestamp: '10:41',
        toolId: 'coding',
      },
      {
        id: 'm2',
        role: 'assistant',
        isPreviewSample: true,
        timestamp: '10:42',
        toolId: 'coding',
        content: `### Spatial Orb Shader & Damping Pattern

For fluid transitions across **Idle**, **Listening**, **Thinking**, and **Responding**, separate visual targets from frame-by-frame interpolation using exponential damping (\`THREE.MathUtils.damp\`).

#### 1. GLSL Fresnel Rim Illumination

\`\`\`glsl
varying vec3 vNormal;
varying vec3 vWorldPos;
uniform float uGlowIntensity;
uniform vec3 uColorCyan;
uniform vec3 uColorViolet;

void main() {
  vec3 viewDir = normalize(cameraPosition - vWorldPos);
  float fresnel = pow(1.0 - max(0.0, dot(viewDir, normalize(vNormal))), 2.6);
  vec3 rim = mix(uColorCyan, uColorViolet, 0.45) * fresnel * uGlowIntensity;
  gl_FragColor = vec4(rim, 0.96);
}
\`\`\`

#### 2. Frame-Rate Independent State Damping

\`\`\`ts
useFrame((_, rawDelta) => {
  const delta = Math.min(rawDelta, 0.05);
  sim.speed = THREE.MathUtils.damp(sim.speed, target.speed, 3.2, delta);
  sim.colorMix = THREE.MathUtils.damp(sim.colorMix, target.colorMix, 3.2, delta);
});
\`\`\`

> **Design Preview Note:** This pre-populated conversation demonstrates markdown headings, syntax-highlighted code blocks, and one-click copy controls.`,
      },
    ],
  },
  {
    id: 'sample-fastapi-worker',
    title: 'TypeScript Sliding-Window Rate Limiter',
    toolId: 'coding',
    language: 'en',
    updatedAt: '09:18',
    group: 'today',
    messages: [
      {
        id: 'm3',
        role: 'user',
        content: 'Design a clean sliding-window rate limiter in TypeScript with Express middleware.',
        timestamp: '09:17',
        toolId: 'coding',
      },
      {
        id: 'm4',
        role: 'assistant',
        isPreviewSample: true,
        timestamp: '09:18',
        toolId: 'coding',
        content: `### Sliding-Window Middleware Blueprint

A sliding-window counter avoids boundary burst spikes compared to fixed windows while staying memory-light.

\`\`\`ts
import type { Request, Response, NextFunction } from 'express';

interface Bucket {
  timestamps: number[];
}

export function createRateLimiter(limit: number, windowMs: number) {
  const store = new Map<string, Bucket>();

  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip ?? 'anonymous';
    const now = Date.now();
    const cutoff = now - windowMs;

    const bucket = store.get(key) ?? { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((ts) => ts > cutoff);

    if (bucket.timestamps.length >= limit) {
      return res.status(429).json({ error: 'Rate limit exceeded' });
    }

    bucket.timestamps.push(now);
    store.set(key, bucket);
    next();
  };
}
\`\`\`

| Strategy | Burst Protection | Memory Cost |
| --- | --- | --- |
| Fixed Window | Moderate | O(1) per client |
| Sliding Log | High | O(requests) |
| Token Bucket | Tunable | O(1) per client |`,
      },
    ],
  },
  {
    id: 'sample-study-eigen',
    title: 'Eigenvalues & PCA Geometric Intuition',
    toolId: 'study',
    language: 'en',
    updatedAt: 'Yesterday',
    group: 'earlier',
    messages: [
      {
        id: 'm5',
        role: 'user',
        content: 'Explain eigenvalues and eigenvectors geometrically, then show how PCA uses them.',
        timestamp: 'Yesterday',
        toolId: 'study',
      },
      {
        id: 'm6',
        role: 'assistant',
        isPreviewSample: true,
        timestamp: 'Yesterday',
        toolId: 'study',
        content: `### Geometric Meaning of Eigenvectors

When a linear transformation matrix **A** acts on space, almost every vector changes both length and direction.

- **Eigenvector (v):** A special direction that stays on its exact original line—it only stretches, shrinks, or flips.
- **Eigenvalue (λ):** The scaling factor along that invariant line: \`A · v = λ · v\`.

#### How PCA Uses Them

1. Center the dataset around the origin and compute the **covariance matrix**.
2. Extract the eigenvectors of that covariance matrix—these point along the orthogonal axes of **maximum data variance**.
3. Keep the top *k* eigenvectors with the largest eigenvalues to project high-dimensional data down to a compact subspace without losing dominant structure.`,
      },
    ],
  },
  {
    id: 'sample-arabic-rtl',
    title: 'تصميم واجهات متعددة اللغات (RTL)',
    toolId: 'writing',
    language: 'ar',
    updatedAt: 'Earlier',
    group: 'earlier',
    messages: [
      {
        id: 'm7',
        role: 'user',
        content: 'ما هي أهم مبادئ تصميم واجهات الذكاء الاصطناعي لدعم اللغة العربية بشكل احترافي؟',
        timestamp: 'Earlier',
        toolId: 'writing',
      },
      {
        id: 'm8',
        role: 'assistant',
        isPreviewSample: true,
        timestamp: 'Earlier',
        toolId: 'writing',
        content: `### مبادئ التصميم الاحترافي للواجهات العربية (RTL)

يدعم نظام **NEXA AI** التبديل الكامل لاتجاه الواجهة من اليمين إلى اليسار مع الحفاظ على وضوح كتل الأكواد البرمجية من اليسار إلى اليمين.

- **اتجاه التدفق المنطقي:** استخدام خصائص CSS المنطقية مثل \`ms-auto\` و \`text-start\` لضمان انعكاس الشريط الجانبي والفقاعات بسلاسة.
- **الأرقام والرموز:** تبقى المعادلات وكتل البرمجة باتجاه \`LTR\` لسهولة القراءة التقنية.
- **التوازن البصري:** اختيار خطوط نظيفة واضحة المسافات مع تباين مريح في الوضع الداكن.`,
      },
    ],
  },
];

export function buildPreviewSampleResponse(
  prompt: string,
  toolId: ToolId,
  language: LanguageCode,
  variantIndex = 0,
): string {
  const cleanPrompt = prompt.trim();

  if (language === 'ar') {
    return `### معاينة استجابة NEXA AI (${variantIndex % 2 === 0 ? 'مسار منظم' : 'صياغة بديلة'})

هذه **استجابة معاينة تصميمية** توضّح شكل مخرجات المساعد داخل وضع **${toolId.toUpperCase()}** لطلبك:

> "${cleanPrompt}"

- **الهيكلة الذكية:** عرض واضح للعناوين والقوائم مع دعم كامل لاتجاه النص من اليمين إلى اليسار.
- **تفاعل المجسم الثلاثي الأبعاد:** ينتقل المجسم بسلاسة بين حالات الاستماع والتفكير والاستجابة.

\`\`\`ts
// مثال معاينة للنسخ السريع
export const nexaPreviewConfig = {
  mode: "${toolId}",
  direction: "rtl",
  sampleOnly: true,
};
\`\`\``;
  }

  if (toolId === 'coding') {
    return variantIndex % 2 === 0
      ? `### Architecture Preview for Your Prompt

This is a **sample UI preview response** demonstrating how NEXA AI renders structured engineering answers for:
> "${cleanPrompt}"

#### Recommended Module Outline

1. **Pure Domain Layer:** Isolate state transitions and validation from UI components.
2. **Typed Boundaries:** Enforce explicit request/response contracts with discriminated unions.

\`\`\`typescript
export interface TaskResult<T> {
  ok: boolean;
  data: T;
  durationMs: number;
}

export async function runPipeline<T>(
  input: T,
  transform: (value: T) => Promise<T>,
): Promise<TaskResult<T>> {
  const start = performance.now();
  const data = await transform(input);
  return {
    ok: true,
    data,
    durationMs: Math.round(performance.now() - start),
  };
}
\`\`\`

*Note: This frontend preview uses realistic sample output rather than a live LLM connection.*`
      : `### Alternate Engineering Preview

Here is an alternate **sample UI preview layout** for *"${cleanPrompt}"*:

\`\`\`typescript
type Handler<T> = (payload: T) => void;

export function createEventBus<Events extends Record<string, unknown>>() {
  const listeners = new Map<keyof Events, Set<Handler<never>>>();

  return {
    on<K extends keyof Events>(event: K, fn: Handler<Events[K]>) {
      const set = listeners.get(event) ?? new Set();
      set.add(fn as Handler<never>);
      listeners.set(event, set);
      return () => set.delete(fn as Handler<never>);
    },
  };
}
\`\`\`

| Characteristic | Preview Pattern | Benefit |
| --- | --- | --- |
| Type Safety | Generic event map | Compile-time payload checks |
| Cleanup | Returned unsubscribe fn | Zero listener leaks |`;
  }

  if (toolId === 'study') {
    return `### Study Synthesis Preview

Below is a **design preview response** illustrating how NEXA AI structures learning breakdowns for *"${cleanPrompt}"*:

#### Core Mental Model
- **First Principle:** Start from the simplest invariant before layering edge cases.
- **Visual Intuition:** Map abstract relationships onto concrete spatial or geometric analogies.

#### Quick Comparison

| Concept Layer | Focus Question | Verification Check |
| --- | --- | --- |
| Intuition | Why does this happen? | Explain in two plain sentences |
| Mechanism | How do parts interact? | Trace one step-by-step example |
| Application | Where does it break? | Test boundary assumptions |

> **Frontend Preview Notice:** Sample educational output shown for UI & typography demonstration.`;
  }

  if (toolId === 'writing') {
    return `### Editorial Draft Preview

Here is a **sample UI preview draft** tailored to *"${cleanPrompt}"*:

#### Headline Options
1. **Clarity Without Friction:** Built for teams that think across disciplines and time zones.
2. **Spatial Precision, Human Pace:** Technology that recedes until the exact moment you need insight.

#### Opening Paragraph
> Modern tools should adapt to human intent—not the other way around. By pairing calm spatial feedback with structured multilingual expression, every workflow stays focused from first draft to final delivery.

*Sample preview copy generated locally for interface demonstration.*`;
  }

  if (toolId === 'creative') {
    return `### Creative Concept Preview

Visual and narrative direction sample for *"${cleanPrompt}"*:

- **Atmosphere & Palette:** Deep obsidian void illuminated by glacial cyan rim light and ionized violet refraction.
- **Kinetic Rhythm:** Slow orbital drift punctuated by crisp geometric alignment whenever attention locks onto a focal node.
- **Spatial Framing:** Layered depth planes with clean foreground typography and unobstructed central light architecture.

*Design preview output demonstrating bullet hierarchy and visual concept formatting.*`;
  }

  if (toolId === 'voice') {
    return `### Voice Session Preview

Transcribed input received for **${language.toUpperCase()}** acoustic mode:

> "${cleanPrompt}"

1. **Concise Spoken Summary:** Key points are prioritized in short, natural clauses suited for audio playback.
2. **Reactive Orb Synchronization:** The 3D holographic core shifts from inward **Listening** focus to **Thinking** synthesis and expressive **Responding** wave modulation.

*Frontend voice UI preview — sample response only.*`;
  }

  return `### Structured Preview Response

This **frontend design preview** demonstrates NEXA AI's conversational layout, markdown rendering, and reactive 3D orb cycle for:

> "${cleanPrompt}"

#### Key Highlights
- **Multilingual & RTL Ready:** Switch among 11 languages including Arabic RTL at any time without losing thread context.
- **Interactive Controls:** Copy formatted output, regenerate an alternate preview variation, or halt streaming with **Stop generating**.

\`\`\`json
{
  "workspace": "NEXA AI",
  "mode": "${toolId}",
  "language": "${language}",
  "previewOnly": true
}
\`\`\``;
}
