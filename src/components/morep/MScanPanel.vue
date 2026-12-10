<script setup lang="ts">
import { onBeforeUnmount, ref } from "vue";
import MButton from "./MButton.vue";
import MIcon from "./MIcon.vue";
import MInput from "./MInput.vue";

// PHONE.1.1 / PHONE.2.1 scanner: the navy camera panel that reads a barcode or QR code (PO number, packing slip,
// item label), with "Type it instead" always available below. The camera starts only when the person taps
// "Use the camera" and only where the browser has BarcodeDetector; elsewhere the panel shows the prompt and the
// typed field does the job. Emits `scan` with the code read or typed. A screen with its own typed form (its own
// label, toggle and submit) puts it in the `typed` slot.
const props = withDefaults(defineProps<{ prompt?: string; typeLabel?: string; typePlaceholder?: string }>(), {
	prompt: "Point the camera at the barcode",
	typeLabel: "Type the number",
	typePlaceholder: "",
});
const emit = defineEmits<{ scan: [code: string] }>();

interface Detector {
	detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}
type DetectorCtor = new (opts?: { formats?: string[] }) => Detector;
const Ctor = (globalThis as unknown as { BarcodeDetector?: DetectorCtor }).BarcodeDetector;
const canScan = !!Ctor && typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia;

const video = ref<HTMLVideoElement>();
const live = ref(false);
const problem = ref("");
const typed = ref("");
let stream: MediaStream | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;

async function start() {
	problem.value = "";
	try {
		stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
		live.value = true;
		await Promise.resolve();
		if (!video.value) return;
		video.value.srcObject = stream;
		await video.value.play();
		const detector = new Ctor!();
		const tick = async () => {
			if (!live.value || !video.value) return;
			const found = await detector.detect(video.value).catch(() => []);
			if (found[0]?.rawValue) {
				stop();
				emit("scan", found[0].rawValue);
				return;
			}
			timer = setTimeout(tick, 250);
		};
		void tick();
	} catch {
		stop();
		problem.value = "The camera is not available. Type the number instead.";
	}
}
function stop() {
	live.value = false;
	if (timer) clearTimeout(timer);
	stream?.getTracks().forEach((t) => t.stop());
	stream = undefined;
}
function submitTyped() {
	const code = typed.value.trim();
	if (code) emit("scan", code);
}
onBeforeUnmount(stop);
</script>

<template>
	<div class="flex flex-col gap-4" data-scan-panel>
		<div
			class="relative flex aspect-[4/3] w-full flex-col items-center justify-center gap-4 overflow-hidden rounded-lg bg-ink p-4 text-center text-surface-0"
		>
			<video
				v-show="live"
				ref="video"
				class="absolute inset-0 h-full w-full object-cover"
				muted
				playsinline
				aria-hidden="true"
			></video>
			<div class="relative h-24 w-3/4 rounded-md border-2 border-surface-0/80" aria-hidden="true"></div>
			<p class="relative text-label">{{ prompt }}</p>
			<MButton v-if="canScan && !live" class="relative" icon="camera" @click="start">Use the camera</MButton>
			<MButton v-else-if="live" class="relative" variant="tertiary" @click="stop">Stop the camera</MButton>
		</div>
		<p v-if="problem" role="status" class="text-caption text-muted">{{ problem }}</p>
		<slot v-if="$slots.typed" name="typed" />
		<form v-else class="flex items-end gap-2" @submit.prevent="submitTyped">
			<label class="flex min-w-0 flex-1 flex-col gap-1">
				<span class="text-label text-ink">{{ props.typeLabel }}</span>
				<MInput v-model="typed" kind="scan" :placeholder="typePlaceholder" />
			</label>
			<MButton type="submit" size="touch" :disabled="!typed.trim()">Find</MButton>
		</form>
	</div>
</template>
