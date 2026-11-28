<script lang="ts">
	import { Window, Intro, Intro2, Works } from '$lib';
	import { onMount, onDestroy } from 'svelte';
	import { menuOpen,foldersCount } from '$lib/store';

	let { data } = $props();
	let d = $derived(data);	

	let container = $state<HTMLElement | undefined>(undefined);
	let scroller = $state<HTMLElement | undefined>(undefined);
	let sections = $state<any[]>([]); // Using any[] as the initial type

	let totalExtraFoldersCount = $derived($foldersCount);


	$effect(() => {
		if (!scroller) return;
		let s = scroller as HTMLElement;

		const BodyFocus = () => {
			if ($menuOpen == true) {
			startViewTransition(function () {
				menuOpen.set(false);
			});
			}
		};

		const handleFocusIn = (e: FocusEvent) => {
			if (s.contains(e.target as Node)) {
				BodyFocus();
			}
		};

		s.onclick = BodyFocus;
		s.addEventListener('wheel', (e) => {
			if(e.deltaY > 0){	BodyFocus(); }
		});
		s.addEventListener('focusin', handleFocusIn);

		return () => {
			if (s) {
				s.onclick = null;
				s.removeEventListener('wheel', BodyFocus);
				s.removeEventListener('focusin', handleFocusIn);
			}
		};
	});

	onMount(() => {
		function debounce(func: Function, timeout = 300) {
			let timer: ReturnType<typeof setTimeout>;
			return (...args: any[]) => {
				clearTimeout(timer);
				timer = setTimeout(() => {
					func(...args);
				}, timeout);
			};
		}

		if (!scroller) return;

		function checkScrollButtons(el: HTMLElement) {
			if (!el || !el.isConnected) return; 
			const atStart = el.scrollLeft >= 0 && el.scrollLeft <= 100;
			const atEnd = Math.ceil(el.scrollLeft + el.clientWidth) >= el.scrollWidth - 100;

			// Optional: add classes if needed
			if (atStart) {
				el.classList.add('at-start');
			} else {
				el.classList.remove('at-start');
			}

			if (atEnd) {
				el.classList.add('at-end');
			} else {
				el.classList.remove('at-end');
			}
		}

		const debouncedScrollCheck = debounce(() => checkScrollButtons(scroller!));
		const debouncedResizeCheck = debounce(() => checkScrollButtons(scroller!));

		scroller.addEventListener('scroll', debouncedScrollCheck);
		window.addEventListener('resize', debouncedResizeCheck);
		checkScrollButtons(scroller); // Initial check

		// Return cleanup function properly
		return () => {
			if (scroller) {
				scroller.removeEventListener('scroll', debouncedScrollCheck);
				window.removeEventListener('resize', debouncedResizeCheck);
			}
		};
	});

	onDestroy(() => {
		// Clear DOM references to prevent memory leaks
		container = undefined;
		scroller = undefined;
		sections = [];
	});

	$effect(() => {
		if (totalExtraFoldersCount >= 10) {
			foldersCount.set(10);
		}
	});

	function startViewTransition(callback: () => void) {
		if (!document.startViewTransition) {
			// Fallback for browsers that don't support View Transitions
			callback();
			return;
		}

		// Start a view transition
		return document.startViewTransition(() => {
			// Update the DOM within the transition
			callback();
		});
	}

	function escapeKey(event: KeyboardEvent) {
		if (event.key === 'Escape' || event.code === 'Escape') {
			menuOpen.set(false);
		} else {
			return;
		}
	}


</script>

<div class="container" bind:this={container}>
	<section class="mainContain scroller" bind:this={scroller}>
		
		<Window
			role="child"
			class="contentContain"
			color="var(--tritary-color-muted)"
			styleOn="--hoverC:var(--tritary-color)"
			bind:this={sections[0]}
		>
			<Intro2 data={d || {}} />
		</Window>
			{#each {length: totalExtraFoldersCount} as _, i}
				{@const lightness = 84}
				{@const hsl = `hsl(${(i * Math.random() * 137.508) % 360}, 75%, ${lightness}%)`}
				<Window role="child" class="contentContain" color={hsl} styleOn="--hoverC:{hsl}" bind:this={sections[i + 1]}>
					<!-- <Works data={d || {}} /> -->
					<Intro2 data={d || {}} />
				</Window>
			{/each}
	</section>
</div>

<style>
	:root {
		--scale: 0;
	}
	
	@property --padding-genral {
		syntax: '<length>';
		initial-value: 1rem;
		inherits: true;
	}

	:global(body:has(noscript .mainContain)) {
		.container:has(.scroller) {
			background-color: rgb(0, 0, 0);
			display: none;
		}
	}

	.container {
		position: relative;
		inset: 0;
		width: 100vw;
		height: 100lvh;
		overflow: hidden;
		z-index: 0;
	}

	.mainContain {
		position: relative;
		display: flex;
		flex-direction: row;
		scroll-snap-type: x mandatory;
		height: 99.8%;
		width: auto;
		gap: 7dvw;
		padding-inline: 5dvw;
		overflow-y: hidden;
		overflow-x: auto;
		will-change: transform, scale, background-color;
	}

	/* carousel control logic and animation */

	@supports selector(::scroll-button(*)) {	
		.scroller {
			&::scroll-button(*) {
				--_btn-shadow-color: color-mix(
					in srgb,
					var(--color-bg, #ffffff),
					rgba(65, 60, 39, 0.181) 70%
				);
				--_btn-border-color: color-mix(
					in srgb,
					var(--accent-color, #ffffff),
					rgba(90, 86, 70, 0.181) 65%
				);
				/* outline: solid red; */
				position: fixed;
				top: anchor(top);
				left: anchor(left);
				right: anchor(right);
				bottom: anchor(bottom);
				bottom: 4%;
				background: rgba(197, 197, 197, 0.762);
				color: var(--color-text);
				color: color-mix(
					in srgb,
					var(--primary-color, var(--color-heading)) 60%,
					var(--color-heading, #1d1b20)
				);
				border: solid 2px var(--_btn-border-color);
				background-color: color-mix(in srgb, var(--color-bg, #ffffff), rgba(255, 255, 255, 0.61) 50%);

				filter: drop-shadow(var(--_btn-shadow-color) 0px 28px 10px);
				width: 70px;
				margin-inline: 0;
				aspect-ratio: 1;
				font-size: 30px;
				display: grid;
				place-content: center;
				cursor: pointer;
				z-index: 10;
				transition:
					width 0.8s cubic-bezier(0, 1.47, 0.28, 0.97),
					opacity 0.9s ease-in-out;
			}

			&::scroll-button(*):disabled {
				visibility: hidden;
				opacity: 0;
			}

			&::scroll-button(left) {
				content: '<' / 'Scroll Left';
				position-anchor: --button-left;
				left: calc(var(--end2) * 1%);
				border-radius: 5% 50% 50% 5%;
			}

			&::scroll-button(right) {
				content: '>' / 'Scroll Right';
				position-anchor: --button-right;
				right: calc(var(--end1, 0) * 1%);
				border-radius:  50% 5% 5% 50% ;
			}
		}

		/* button grow animation */
		:global(body:has(.at-start, .at-end)) {
			.scroller::scroll-button(*):not(:disabled) {
				width: 5rem;
			}
		}

		:global(body:has(.at-end)) {
			.scroller::scroll-button(left){
				width: 6rem;
			}
		}
	}
	:global(.child-container.contentContain) {
		margin-top: 1px ;
		position: relative;
		top: 10px;
		flex: 0 0 89vw;
		flex-basis: clamp(60vw, 100%, 90vw);
		height: 97.5%;
		background-color: color-mix(
			in srgb,
			var(--hoverC, var(--white)),
			rgba(255, 255, 255, 0.466) 70%
		);
		transition: 200ms ease-out;
		transition-property: top, height;
		display: grid;
		grid-template-columns: repeat(60, 1fr);
		grid-template-rows: repeat(40, 1fr);
		scroll-snap-align: center;
		box-shadow: rgba(0, 0, 0, 0.1) -4px 9px 25px -6px;
	}

	:global(.contentContain:hover) {
		background-color: color-mix(
			in srgb,
			var(--hoverC, var(--white)),
			rgba(255, 255, 255, 0.466) 30%
		);
		transition: 0.1s ease-out;
	}

	:global(.contentContain :is(.pad)) {
		display: grid;
		position: relative;
		grid-column: 1/-1;
		grid-row: 1/-1;
		padding-inline: var(--padding-genral) !important;
	}

	@media (width < 900px) {
		.mainContain.scroller {
			display: block;
			padding-inline: 3%;
			width: 100dvw;
		}
	}
</style>
