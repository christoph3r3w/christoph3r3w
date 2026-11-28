<script lang="ts">
	import { onMount,tick } from 'svelte';
	import { OrderedList, ContactForm, StickerBed,Carousel } from '$lib';
	import {firstLoad} from '$lib/store';
	import { fade} from 'svelte/transition';
	import QRCode from 'qrcode';
	import { ListCollapse, ListIndentDecrease, QrCode, XIcon,ArrowUpRight,BookText } from '@lucide/svelte';
	import {audioAction} from '$lib/audio/audio.action.js';
	import { audio } from '$lib/audio/audio.js'

	
	interface Props {
		data?: any;
	}

	interface Work {
		title?: string;
		slug?: string;
		published?: { is: boolean; date: string };
		description?: string;
		assets?: { image?: string[]; icon?: string; color?: string };
		link?: { src?: string; showType?: '' | 'mobile' | 'desktop' | 'none' };
		dateStart?: string;
		dateEnd?: string;
		status?: { is?: string; sticker?: string };
		contentBlock?: Array<{
			text?: string[];
			images?: string[];
			h2?: string;
			html?: string;
			video?: string;
		}>;
		collaborators?: Record<string, string>;
		tags?: string[];
		m5?:(filenumber : number) => void;
	}

	interface Pagination {
		currentPage: number;
		totalPages: number;
	}

	let { data } : Props = $props();
	let { projects, delay = 0 } = $derived(data);
	let dataWorks2 = $state<unknown[]>([]);
	let m8 = $derived(projects.then((res:any) => res));

	// Promise Handling Session 
	$effect(() => {
		let cancelled = false;

		(async () => {
			if (!projects || typeof (projects as Promise<unknown>).then !== 'function') {
				if (!cancelled) dataWorks2 = [];
				return;
			}

			const result = await (projects as Promise<Work[]>);
			if (!cancelled) {
				dataWorks2 = result;
			}
		})();

		return () => {
			cancelled = true;
		};
	});


	let pagination = $derived(dataWorks2?.[0]?.pagination ?? 'none');
	let paginationLimit = $derived(pagination.isNaN ? '' : parseInt(pagination));
	let contentLoad = $state<boolean[]>([]);
	let openDetailsIndex = $state<number | null>(null);
	let m4 = $derived(openDetailsIndex);

	let works = $derived(dataWorks2[1]?.works?.filter((w: any) => w?.published?.is === true).slice(0) || []);
	let fileLinks = $derived(works[m4 ?? 0]?.link.src || '');
	let qrTimeout: ReturnType<typeof setTimeout> | null = $state(null);
	let qrURL = $state('');
	let showQr: boolean = $state(false);
	let showDescription: boolean = $state(false);

	const toggleQR = () => {
		showQr = !showQr;
	};

	async function generateQRCode(text: string): Promise<string> {
		if (!text) {qrURL = '';	return qrURL;}

		try {
			qrURL = await QRCode.toDataURL(text, {
				width: 200,
				margin: 1,
				color: { dark: showQr ? '#000000' : '#00000010', light: '#00000000' }
			});} 
		catch (err) {console.error(err);}
		
		return qrURL;
	}

	function clearQRTimeoutOnUnmount() {
		if (qrTimeout !== null) {
			clearTimeout(qrTimeout);
			qrTimeout = null;
		}
	}

	function handleSummaryEsc(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			e.preventDefault();
			const detailsElement = (e.currentTarget as HTMLElement).closest('details');
			if (detailsElement) detailsElement.open = false;
		}
	}

	function handleClose(e: MouseEvent) {
		e.preventDefault();
		const details = e.currentTarget as HTMLElement;
		const detailsElement = details.closest('details');
		if (!detailsElement) return;

		// Blur active element inside the details content before closing
		if (document.activeElement && detailsElement.contains(document.activeElement)) {
			(document.activeElement as HTMLElement).blur();
		}

		detailsElement.open = false;
	}

	function moveDescription(e: MouseEvent) {
		const parentDetails = (e.currentTarget as HTMLElement).closest('details');

		if (parentDetails) {
			const descriptions = parentDetails.querySelectorAll('.work-description');
			descriptions.forEach((desc) => {
				desc.classList.toggle('move-description');
			});

			// Only toggle the description in the current details element
			const currentDetails = (e.currentTarget as HTMLElement).closest('details');
			if (currentDetails) {
				const currentDescription = currentDetails.querySelector('.work-description');
				if (currentDescription && currentDescription.classList.contains('move-description')) {
					showDescription = true;
				} else {
					showDescription = false;
				}
			}
		}
		return showDescription;
	}

	function clearLoadAnimation() {
		setTimeout(() => {
			firstLoad.set(false);
		}, delay ?? 2000);
	}

	function handleProjectToggle(e: MouseEvent) {
		const fileNumber = (e.target as HTMLElement).closest('[data-open-file]')?.getAttribute('data-open-file');
		if (!fileNumber) return;

		const el = document.querySelector<HTMLElement>(`.file-${fileNumber}`);
		if (!el) return;

		el.setAttribute('open', '');
		el.style.setProperty('z-index', '9');
	}

	onMount(() => {
		tick(); 
		projects.then(() => {
			clearLoadAnimation();
			// let m3 = document.querySelector('.file-4')?.setAttribute('open','');
		});
		return () => {
			clearQRTimeoutOnUnmount();
			works = [];
			fileLinks = '';
			delay = 0;
		};
	});

	$effect(() => {
		projects.then(() => {
			clearLoadAnimation();
			// let m3 = document.querySelector('.file-4')?.setAttribute('open','');
			let m6 = document.querySelectorAll<HTMLElement>('.file:not([open])').forEach(file => {
				file.style.removeProperty('z-index');
			});

			(() => {
				const el = document.querySelectorAll<HTMLElement>('button[data-open-file]');

				for (const btn of el) {
					const btnParent: HTMLElement | null = btn.parentElement;
					const fileNumber = btn.getAttribute('data-open-file');
					const linkedFiles = document.querySelector<HTMLElement>(`.file-${fileNumber}`)
					let fileColor = linkedFiles?.style.getPropertyValue('--file-primary-color') || getComputedStyle(linkedFiles ?? document.documentElement).getPropertyValue('--file-primary-hue');
					let title = linkedFiles?.querySelector('.file-title')?.textContent;
					btn.textContent = title || '...';
					if (btnParent) {
						btnParent.style.setProperty('--file-pill-color', fileColor);
						btnParent.setAttribute('data-file-pill-color', fileColor);
					}
				}
			})();
		});

		generateQRCode(fileLinks);
		if (m4 === null) {
			showQr = false;
			clearTimeout(qrTimeout ?? undefined);
			qrTimeout = null;
		} else if (showQr) {
			qrTimeout = setTimeout(() => {
				showQr = false;
				qrTimeout = null;
			}, 6000);
		}

		return () => {
			clearQRTimeoutOnUnmount();
		};
	});
</script>

<svelte:head>
	<link rel="preload" fetchpriority="auto" as="image" href="/works-assets/material-assets/paper 1 black&white transparent cropped (Custom).avif" />
	<link rel="preload" fetchpriority="auto" as="image" href="/works-assets/material-assets/paper 1 black&white transparent cropped (Custom flipped).avif" />
	<link rel="preload" fetchpriority="low" as="image" href="/works-assets/material-assets/Chris website14.avif" />
</svelte:head>

{#snippet summaryContent(work: Work, i: number)}
	<summary
		class={work?.status?.is == 'experiment' ? 'experiment' : work?.status?.is == 'small'? 'small experiment' : ''}
		onmouseenter={() => {handleClose;}}
		onkeydown={handleSummaryEsc}
		use:audioAction={{
			sounds: {
				mouseenter: 'hover',
			}, volume: 0.25 + i * 0.1, playbackRate: (work?.status?.is == 'experiment' || work?.status?.is == 'small') ? 1.3 : Math.max(.35, Math.min(.55, 0.8 + Math.tan(i * 0.8) * 0.12))
		}}
	>
		{#if work?.assets?.icon?.trim()}
			<span class="work-icon-span">
				<img src={work?.assets?.icon} alt={work.title} width="auto" height="30" />
			</span>
		{/if}
		<span class="file-title">{work.title}</span>
		<span class="small-description">{work.slug}</span>
		<div class="side-description">
			<span class="date-start">{work?.dateEnd || work.dateStart || ''}</span>
			<span class="status">{work?.status?.sticker || (work?.status?.is && work.status.is !== 'small' ? work.status.is : '') || ''}</span>
		</div>
		<div class="close-file-icon">
			<XIcon />
		</div>
	</summary>
{/snippet}

{#snippet files(work: Work, i: number)}
	{#key work.slug}
		<details
			class="file file-{i + 1} {$firstLoad ? 'jump' : ''}"
			style="--file-index:{i + 1}; --work-icon: url('{work?.assets?.icon}'); 
				{work?.assets?.color ? `--file-primary-color:${work?.assets?.color}`: ''}"
			ontoggle={(e) => {
				if (e.currentTarget.open) {
					openDetailsIndex = i;
					contentLoad[i] = true;
					audio.play('clickOutLong', {volume: 0.55});
				} else if (openDetailsIndex === i) {
					openDetailsIndex = null;
					contentLoad[i] = false;
					audio.play('clickOut');
				}
			}}
		>
			{@render summaryContent(work, i)}
			{@render workDescription(work)}
			{@render workAssets(work, i)}
		</details>
	{/key}
	
{/snippet}

{#snippet workAssets(work: Work, index: number)}
	<article class="work-assets" >
		<div class="asset-border b-left"></div>
		<div class="asset-border b-right"></div>
		<div class="asset-border b-bottom"></div>
		{@render workDescription(work)}
		
		{#if work.contentBlock}
			{#if work.contentBlock.length === 0 && work.description}
				<article class="content-block">
					<p>{work.description}</p>
				</article>
			{/if}
			{#each work.contentBlock as block, i}
				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
				<article class="content-block block-{i}" onclick={(e) => handleProjectToggle(e)} >
					{#if block.h2}	<h2>{block?.h2}</h2>{/if}
					{#if block.text && block.text.length > 1}
						{#each block.text as textLine}
							<p>{@html textLine}</p>
						{/each}
					{:else if block.text}
						<p>{@html block.text}</p>
					{/if}
					{#if block.images || block.video }
					{#if contentLoad[index]}
						{#await projects then dataWorks} 
						<Carousel imageBlock={block.images} blockIndex={i} controls={['base']} >
						{#each block.images as img}
							<span	class="asset-img-ctnr" >
								<picture >	
									<img src={img} alt={'Image'} loading="lazy"
									 sizes="(min-width:1920px) 1280px, (min-width:1080px) 640px, (min-width:768px) 400px"
									/>
								</picture>
							</span>
							{/each}
						</Carousel>
						{:catch error}
							<p>Error loading images: {error.message}</p>
						{/await}
						{/if}
					{/if}
					{#if block.html}
						{@html block.html}
					{/if}
				</article>
			{/each}
		{/if}
		<button class="show-info" onclick={moveDescription}>
				{#if showDescription}
					<ListIndentDecrease size="20" />
				{:else}
					<BookText size="20" />
				{/if}
			</button>
	</article>
{/snippet}

{#snippet workDescription(work: Work)}
	<article id={`${work.title}-file`} class="work-description {showQr ? 'show-qr-links' : ''}">
		<h2>{work.slug}</h2>
		<div class="description-space"></div>
		<div class="description-info">
			<ul class="collaborators">
				{#if work?.collaborators}
					{#each Object.entries(work.collaborators) as [role, name] (role)}
						<li>
							<p class="collaborator-role">{role}</p>
							<span class="list-line"></span>
							<p class="collaborator-name">{name}</p>
						</li>
					{/each}
				{/if}
			</ul>
			<ul class="tools stamp">
				<li class="tags">HTML</li>
				<li class="tags">CSS</li>
				<li class="tags">JavaScript</li>
				{#each work.tags as tag, i}
					<li class="tags" style="--tag-id:{i + 3 + tag.length}">{tag}</li>
				{/each}
			</ul>
		</div>
	</article>

		<!-- the section behind the description -->
	<article class="work-description note stamp {showQr ? 'show-qr-qr' : ''}">
		<div class="description-space">
			<button class="wavyBox" onclick={moveDescription}
			use:audioAction={{
				sounds: {
					pointerdown:'slideFlick'
				},
				volume:showDescription ? 0.3 : 0,
				playbackRate: 1.2
			}}
			use:audioAction={{
				sounds: {
					pointerdown: 'slideOut'
				},
				volume:showDescription ? 0.25 : 0.4,
			}}>
				{#if showDescription}
					<ListCollapse size="20" />
				{:else}
					<ListIndentDecrease size="20" />
				{/if}
			</button>
		</div>
		<div class="qr-container">
			{#if work.link}
				{@const isDisabled = !work.link.src?.trim() || work.link.showType == 'desktop' }
				{#if showQr}
					<p>Scan the QR code to visit the site</p>
				{/if}
				{#if work.link.showType != 'desktop'}
				<img src={qrURL} alt="QR Code" class="qr-code" />
					<button class="{{ disabled: isDisabled }} qr-btn" onclick={() => toggleQR()} style={showQr ? 'opacity: 0' : 'opacity: 1'} >
						{#if !showQr}
							<QrCode size="50" color="var(--black)" />
						{/if}
					</button>
				{/if}
			{:else}
				<p>No link available for this project</p>
			{/if}
		</div>
		<div class="description-links">
			{#if work?.link?.showType != 'none'}			
				{#if work.link?.showType != 'mobile' && work?.link?.src?.trim()}
					<a
						class="{{ disabled: !work?.link?.src }} link-btn"
						href={work?.link?.src}
						target="_blank"
						rel="noopener noreferrer"
					>
						{#if showQr}
							Link <ArrowUpRight size="16" />
						{:else}
							Visit site
						{/if}
					</a>
				{/if}
				{#if work?.link?.showType != 'desktop' }
					<button
						class="{{ disabled: !work?.link?.src?.trim() }} qr-btn"
						onclick={() => toggleQR()}
						title={showQr ? 'close QR' : 'Qr code'}
					>
						{#if showQr}
							<XIcon />
						{:else}
							<QrCode />
						{/if}
					</button>
				{/if}
			{/if}
		</div>
	</article>
{/snippet}

{#snippet loadingFiles()}
	{@const t = 4}
	{#each { length: t }, i}
		<details 
			transition:fade
			class="file loading"
			style="--file-index:{i + 1}; --file-primary-color:rgba(213, 213, 213, 0.904); --total-work:{t}"
			
		>
			<summary tabindex="-1" class="experiment"
			
			use:audioAction={{
				sounds: {
					animationstart: 'scroll',
				}, volume: .5, playbackRate: i % 2 === 0 ? 1.2 : 0.8
			}}>
				<span class="work-title">...loading</span>
			</summary>
		</details>
	{/each}
{/snippet}

{#snippet contactForm()}
	<details
		transition:fade
		class="file file-{works.length} file-contact"
		style="--total-work:{works.length + 1}; --file-index:calc(var(--total-work) + 1); --work-icon: url('/works-assets/material-assets/Chris website14.avif'); --file-primary-color:green;"
	>
		<summary tabindex="-1" class="experiment">
			<span class="file-title"> your project here ??? </span>
			<div class="close-file-icon">
				<svg
					width="24"
					height="24"
					viewBox="0 0 24 25"
					fill="none"
					xmlns="http://www.w3.org/2000/svg"
				>
					<path
						d="M23.2396 21.8955C23.7523 22.4204 23.7523 23.2715 23.2396 23.7965C22.9841 24.0581 22.6481 24.1906 22.3121 24.1906C21.9761 24.1906 21.6401 24.0599 21.3846 23.7965L11.8121 13.996L2.23956 23.7965C1.98406 24.0581 1.64806 24.1906 1.31206 24.1906C0.97606 24.1906 0.640063 24.0599 0.384563 23.7965C-0.128187 23.2715 -0.128187 22.4204 0.384563 21.8955L9.95706 12.0951L0.384563 2.29474C-0.128187 1.76978 -0.128187 0.918677 0.384563 0.393719C0.897313 -0.13124 1.72857 -0.13124 2.24132 0.393719L11.8138 10.1942L21.3863 0.393719C21.899 -0.13124 22.7303 -0.13124 23.2431 0.393719C23.7558 0.918677 23.7558 1.76978 23.2431 2.29474L13.6706 12.0951L23.2396 21.8955Z"
					/>
				</svg>
			</div>
		</summary>
		<article class="work-description">
			<h2>Lets get in contact</h2>
			<!-- <div class="description-space"></div>  -->
			<div class="description-info">
				<form action="/contactForm" method="post">
					<fieldset>
						<input type="text" name="name" placeholder="full Name" required />
						<input type="email" name="email" placeholder="Your Email" required />
					</fieldset>
					<fieldset>
						<textarea name="message" placeholder="Your Message" required></textarea>
					</fieldset>
					<button type="submit">Send</button>
				</form>
			</div>
			<div class="mail-preview">
				<h2>x</h2>
			</div>
		</article>
	</details>
{/snippet}

{#snippet noFiles()}
	<details class="work-cover" style="--file-index:4">
		<summary tabindex="-1" class="experiment">
			<p class="cover-content no-files">it seems quite here</p>
		</summary>
	</details>
{/snippet}

<div class="work-section pad" id="works" style="--file-index:0; --total-work:{works.length};">
	<section class="Orderedlist-container">
		<OrderedList {pagination} {works} {m8} />
	</section>
	
	<!-- onclick it will close all details -->
	<details class="work-cover" id="folder-cover">
		<summary tabindex="-1">
			<p class="cover-content text">Portfolio</p>
			<StickerBed />
		</summary>
	</details>

	{#await projects}
		{@render loadingFiles()}
	{:then dataWorks}
		<!-- {@render loadingFiles()} -->
		{#each works as work, i}
			{@render files(work, i)}
		{:else}
			{@render noFiles()}
		{/each}
	{:catch error}
		<details class="work-cover">
			<summary tabindex="-1" class="experiment">
				<p class="cover-content sticker-label error">something went wrong: {error.message}</p>
			</summary>
		</details>
	{/await}
</div>

<style>
	:root {
		--total-work: 0;
		--move: 0;
		--file-primary-color-amount: 99%;
		--hue-number: 913;

		--file-primary-hue: color-mix(
			in var(--color-space) longer hue,
			hsl(calc(213 * 700 / var(--file-index)), 55%, 38%),
			var(--file-primary-color) 90%
		);
		--file-primary-hue: var(---primary-color);
		--file-cover-color: var(--tritary-color);

		--transition-timing: cubic-bezier(0.294, -0.291, 0.247, 1.056);
		--transition-duration: 600ms;
		--delay-factor: 50ms;

		--sticker-color: var(--file-primary-hue,#e5641ff8);
		--sticker-width: 0;
		--sticker-height: 0;
		--sticker-rotation: 0deg;

		--content-assets-left-gap:43cqw; 
		--content-assets-right-gap:20cqw; 

		--carousel-bottom-gap:0rem;

		font-family: 'Geist Sans', sans-serif;
	}

	@property --file-index {
		syntax: '<integer>';
		inherits: true;
		initial-value: 0;
	}

	@property --file-primary-hue {
		syntax: '<color>';
		inherits: true;
		initial-value: #000;
	}

	.work-section:has(details[open]) .Orderedlist-container {
		filter: opacity(0.3) blur(1px);
		pointer-events: none;
	}

	.work-section {
		position: relative;
		border-radius: inherit;
		gap: 1rem;
		container-type: inline-size;
		will-change: transform, filter, top, left;

		&::selection {
			color: var(--black);
			background-color: yellow;
		}
	}

	/* Hover effect for the summary */
	/* .work-section, */
	.work-section:where(:focus-within,:focus-visible,:hover,.Orderedlist-container:is(:hover, :focus-within)),
	.work-section:where(:focus-within, :focus) {
		--move-all: 17dvw;

		.Orderedlist-container:is(:hover, :focus-within) {
			--move: calc(46vh + (-43vh * var(--file-index) / var(--total-work, 1)));
		}

		/* folder cover animation */
		details.work-cover :is(summary, ::details-summary),
		details.work-cover summary {
			--transition-duration: 600ms;
			--move: calc(40dvh + 1dvw * var(--total-work));

			top: var(--move);
			left: calc(var(--move-all) - 2rem);
			color: var(--color-text);
			filter: blur(0) opacity(0.45);
			backdrop-filter: blur(9px);
			pointer-events: none;
			transition:
				top var(--transition-duration) 100ms,
				left var(--transition-duration) 200ms;
			z-index: 11;

			@container (width < 900px) {
				--move: calc(53vh - var(--total-work));
				inset-inline: 2%;
			}

			&::after {
				pointer-events: none;
			}
		}

		/* files animation */
		details.file :is(summary, ::details-summary),
		details.file:is(:focus-within) summary {
			--move: calc(46vh + (-43vh * (var(--file-index) / var(--total-work, 1))));
			--shadow-1-radius: calc(-4px + 0.5px * (var(--file-index)));
			--shadow-1-color: color-mix(in var(--color-space), var(--file-primary-hue), rgba(0, 0, 0, 0.259) 30%);
			top: calc(var(--move));
			left: calc(0.1dvw * var(--total-work) + 10px * tan(var(--file-index)) + var(--move-all));

			box-shadow:
				var(--shadow-1-color) 0px 5px 8px -5px,
				rgba(0, 0, 0, 0.2) 0px -3px 0px inset;

			transition-property: color, top, left, rotate;

			@starting-style {
				--move: calc(46vh + (-9vh * (var(--file-index) / var(--total-work, 1))));
				opacity: 0;
			}

			@container (width < 900px) {inset-inline: 2%;}

			&:where(.experiment) {
				left: calc(0.7dvw * var(--total-work) + 2dvw * tan(var(--file-index)) + var(--move-all));
				max-width: calc(9.5cqw * var(--total-work) + 30px * tan(var(--file-index)) );
			}		
		}

		/* content on cover animation */
		:global(details.work-cover .cover-content:nth-child(1) ~ .sticker-label) {
			filter: saturate(0.3);
			scale: 1.1;
			opacity: 0;
			transition: all 500ms ease;
		}

		details.file summary span > img {
			opacity: 1;
		}
	}

	/* the details component */
	details {
		border-radius: inherit;
		user-select: text;

		&[open] {display: none;	}
	}

	details {

		&:nth-of-type(1n) summary {
			background-image: url('/works-assets/material-assets/paper 1 black&white transparent cropped (Custom flipped).avif');
		}

		&:nth-of-type(3n) summary {
			background-image: url('/works-assets/material-assets/paper 1 black&white transparent cropped (Custom).avif');
		}

		&:nth-of-type(n) summary.experiment {
			background-image: url('/works-assets/material-assets/Chris website14.avif');
			background-blend-mode: soft-light;
			/* max-width: 60cqw; */
			/* max-width: calc(4cqw * var(--total-work) + 10px * tan(var(--file-index)) + var(--move-all)); */
			max-width: calc(13cqw * var(--total-work) + 50px * tan(var(--file-index)));
		}		
	}


	/* file and folder styling */
	details:nth-of-type(n) > summary {
		position: absolute;
		inset: 0;
		display: flex;
		padding: var(--Padding-genral);
		font-size: 1.5rem;
		list-style-position: outside;
		z-index: calc(10 - var(--file-index));

		background-attachment: fixed;
		background-origin: border-box;
		background-repeat: no-repeat;
		background-size: 100% 100%;
		background-position: 100% 100%;
		background-blend-mode: color-dodge;

		/* Enhanced transitions using the new variables */
		will-change: top, left, right, color, background-color, translate;
		backface-visibility: hidden;
		perspective: 1000px;
		transition:
			top var(--transition-duration) var(--transition-timing)
				calc(var(--file-index) * var(--delay-factor)),
			left var(--transition-duration) var(--transition-timing)
				calc(var(--file-index) * var(--delay-factor)),
			right var(--transition-duration) var(--transition-timing)
				calc(var(--file-index) * var(--delay-factor)),
			color 0.32s ease,
			background-color 0s,
			translate 0.2s var(--transition-timing);

		@supports (corner-shape: superellipse(0)) {
			& {
				corner-shape: superellipse(1.2);
			}
		}

		&::-webkit-details-marker,
		&::marker {
			content: '';
			display: none;
		}

		/* every section in the summary close state */
		> span {
			flex: 0 1 fit-content;
			width: 30px;
			height: fit-content;
			margin-right: 1%;
			overflow: hidden;
			color: color-mix(in var(--color-space), var(--file-primary-hue), rgb(14, 14, 14) 55%);

			font-size: 2rem;
			font-weight: 700;
			text-shadow: 3px 2px 3px rgba(255, 255, 255, 0.2);
		}

		.file-title {
			flex: 2 1 auto;
			flex: 1 1 30%;
			text-wrap: nowrap;
		}

		.close-file-icon {
			height: 2rem;
			width: 2rem;
			text-align: end;
			opacity: 0;
		}

		.small-description {
			flex: 0 2 fit-content;
			white-space: nowrap;
			font-size: 1rem;
			height: 2rem;
			margin-right: 2%;
			display: flex;
			align-items: center;
			justify-content: center;
		}

		.work-icon-span {
			flex: 0 1;
			flex-basis: clamp(2.5%, 100%, 30px);
			position: relative;
			width: fit-content;
			width: 100%;
			height: fit-content;
			filter: drop-shadow(var(--file-line-color2) 0 0px 8px);
		}

		.work-icon-span > img {
			width: clamp(2.5%, 100%, 30px);
			height: 100%;
			aspect-ratio: 1;
			object-fit: cover;
			object-position: start;
			opacity: 0.3;
		}

		.side-description {
			position: absolute;
			transform-origin: left;
			bottom: 1rem;
			left: 2rem;
			rotate: -90deg;
			display: flex;
			height: fit-content;
			width: fit-content;
			flex-wrap: nowrap;
			gap: 10px;

			> span {
				font-size: 1rem;
			}
		}

		@container (width < 500px) {
			.small-description {
				display: none;
			}
		}
	}

	/* folder cover */
	details:is(#folder-cover, .work-cover) summary {
		display: block !important;
		font-size: clamp(2rem, 20vw, 10rem);
		color: var(--color-text);
		background-color: var(--file-cover-color, color-mix(in var(--color-space), var(--hoverC,var(--primary-color,hsl(calc(213 - 90 / var(--file-index)), 55%, 38%))) , rgba(255, 255, 255, 0.338) 70% ));
		background-color: color-mix(
			in var(--color-space),
			var(--hoverC, var(--primary-color, hsl(calc(213 - 90 / var(--file-index)), 55%, 38%))) 60%,
			rgba(255, 255, 255, 0.466) 33%
		);
		background-image: url('/works-assets/material-assets/paper 1 black&white transparent cropped again (Custom flipped).avif');
		background-attachment: fixed  ;
		background-size: none, cover;
		backdrop-filter: blur(2px);
		pointer-events: none;
		cursor: none;
		overflow: hidden;
		border-radius: var(--wc-radius);
		box-shadow:
			rgba(0, 0, 0, 0.4) 0px 2px 4px,
			rgba(0, 0, 0, 0.3) 0px 7px 13px -8px,
			rgba(0, 0, 0, 0.2) 0px -2px 0px inset;

		&::marker {
			display: none;
		}

		/* future content */
		/* &::after{
			content: 'cool';
			position: absolute;
			inset: 0;
			opacity: 1;
			pointer-events:none;
			cursor: pointer;
			color: var(--file-cover-color, color-mix(in var(--color-space), var(--hoverC,var(--primary-color,hsl(calc(213 - 90 / var(--file-index)), 55%, 38%))) , rgba(255, 255, 255, 0.338) 70% ));
			z-index: -1;
		} */

		@container (width < 900px) {
			background-size: cover;
			background-position: 100% 100%;
			--move: calc(53dvh + 1dvw * var(--total-work));
			top: var(--move);
		}
	}

	/* initial general animation for files and folder and cover element */
	/* ///////////////////// */
	/* files covers */
	details.file summary {
		--file-primary-hue: color-mix(in var(--color-space, oklch),
			hsl(calc(var(--hue-number, 213) / var(--file-index)), 55%, 38%),
			var(--file-primary-color) var(--file-primary-color-amount)
		);
		--move: calc(50vh + (-6.9svh * var(--file-index)));
		top: var(--move);
		right: 0;
		
		color: var(--black);
		background-color: color-mix(in var(--color-space), var(--file-primary-hue), var(--color-bg) 10%);
		border-radius: var(--wc-radius) var(--wc-radius) var(--wc-radius) 5px;
		backdrop-filter: blur(50px);

		@container (width < 900px) {
			--move: calc(65vw + (-8.5vw * var(--file-index)));
			border-radius: var(--wc-radius);
			inset-inline: 2%;
		}
	}

	/* files background overlay */
	details.file summary:nth-of-type(n)::before {
		content: '';
		background-color: color-mix(in lab, var(--file-primary-hue), rgba(173, 130, 238, 0.462) 55%);

		position: absolute;
		inset: 1rem;
		top: 4rem;
		left: 3rem;
		border-radius: inherit;
		z-index: 10;
		contain: paint content;
	}

	/* files background textures  */
	details.file:nth-of-type(odd) summary::before,
	details.file summary.experiment::before {
		/* for dark backgrounds */
		background-blend-mode: lighten;
		background-blend-mode: soft-light;
		/* for both */
		background-blend-mode:saturation;
		background-size: cover;
		background-position: 90% 0%;
		filter: opacity(0.5) contrast(150%) grayscale(0.8);
	}

	details.file:nth-of-type(even) summary::before {
		/* for dark backgrounds */
		background-blend-mode: lighten;
		/* for both */
		background-blend-mode: saturation;
		filter: opacity(0.5) contrast(150%) grayscale(0.8);
	}

	details.file summary.experiment:nth-of-type(n)::after {
		content: '';
		position: absolute;
		border-radius: inherit;
		inset: 1rem;
		top: 4rem;
		left: 10cqw;
		transition: 200ms var(--transition-timing);
		outline: 2px solid transparent;

		@starting-style {
			content: none;
			max-width: 0;
			max-height: 0;
			left: 0;
			top: 0;
			transform: translateX(0) rotate(0deg);
		}
	}

	details.file summary.experiment:nth-of-type(n):hover::after {
		top: 2rem;
		transform: translateX(16dvi) rotate(2deg);
		contain: paint content;
	}


	/* when hover or focus stops */
	details.work-cover:not(:hover, :focus, :active) :is(summary, ::details-summary),
	details.work-cover :is(summary, ::details-summary):not(:hover, :focus, :active) {
		transition: 600ms var(--transition-timing);
	}

	details.file:not(:hover, :focus, :active)  :is(summary, ::details-summary),
	details.file :is(summary, ::details-summary):not(:hover, :focus, :active) {
		transition: 250ms var(--transition-timing);
	}

	/* files styling and animation - hover or focus*/
	details.file:nth-of-type(n):is(:hover, :focus) :is(summary, ::details-summary) {
		--hover-file-top: -2rem;
		--hover-file-right: 3svw;

		left: calc(var(--hover-file-right) - (var(--file-index) * 2px));
		transform: rotate(calc(-2deg + 0.5deg * var(--file-index))) translateY(var(--hover-file-top));
		transform : rotate(calc(-2deg + .5deg * var(--file-index))) translateX(var(--hover-file-right)) translateY(var(--hover-file-top));
		transition-property: top, left, transform, height;
		transform-origin: top;
		transition:
			100ms var(--transition-timing),
			box-shadow 0s,
			filter 0s,
			background-color 200ms 100ms,
			transform-origin 0s;
		cursor: pointer;
		background-color: color-mix(in var(--color-space), var(--file-primary-hue), rgba(255, 255, 255, 0.466) 20%);

		@container (width < 900px) {
			--move: calc(46vh + (-43vh * (var(--file-index) / var(--total-work, 1))));
			--hover-file-right: 0vw;
			--hover-file-top: -1rem;
			transform-origin: bottom left;
			transform: unset;
			left: 0;
		}
	}

	/* /////////////////////////////////////// */
	/* The content of the file - open state */
	/* /////////////////////////////////// */
	.work-section:has(details:nth-of-type(n)[open]) details {
		grid-column: span 10;
		z-index: 0;
		display: none;
		background-color: transparent;

		&[open] {
			display: block;
		}
	}

	.work-section:has(details:nth-of-type(n)[open]) details.file > summary {
		--_fold: 52px;
		--_contrast-color: contrast-color(var(--file-primary-hue));
		top: -2%;
		left: 5%;
		transform: rotate(0deg);
		color: var(--file-primary-hue, var(--black));
		background-color: var(--file-primary-hue);
		background-color: color-mix(in lab, var(--file-primary-hue), var(--color-bg) 10%);
		border-radius: var(--wc-radius) var(--_fold) var(--wc-radius) 0;
		transition:
			0.3s var(--transition-timing),
			border-radius 100ms,
			box-shadow none,
			filter none,
			background-color none;

		@supports (corner-shape: superellipse(0)) {
			& {
				corner-shape: round superellipse(0) round round;
			}
		}

		&::-webkit-details-marker,
		&::marker {
			content: '';
			display: none;
		}

		.close-file-icon {
			opacity: 1;
			right: 0;
			display: flex;
			align-items: center;
			padding-left: 10px;
			
			:global(.lucide),svg {
				width: 20px;
				height: auto;
				aspect-ratio: 1;
				stroke-width: 3.2px;
				color:var(--_contrast-color,black);
				color: color-mix(in var(--color-space), var(--file-primary-hue), var(--_contrast-color,black) 80%);
			}

		}

		.close-file-icon::after {
			content: '';
			position: absolute;
			top: 0;
			right: 0;
			width: 3.5rem;
			width: calc(var(--_fold) * 1.15);
			height: 3.7rem;
			height: calc(var(--_fold) * 1.15);
			border-radius: 10px var(--_fold) 10px var(--wc-radius);
			background-color: color-mix(in var(--color-space), var(--file-primary-hue), rgba(25, 25, 31, 0.503) 10%);
			filter: drop-shadow(#322f1e90 0px 1px .5px);
			clip-path: polygon(calc(var(--_fold) * 0.39) 0, 100% calc(var(--_fold) * 0.77), 100% 100%, 0 100%, 0 0);
			z-index: -1;

			@supports (corner-shape: superellipse(0)) {
				& {
					corner-shape: round superellipse(2) round round;
				}
			}
		}
	}

	.work-section:has(details:nth-of-type(n)[open]) details[open].file > summary.experiment {
		background-color: color-mix(in lab, var(--file-primary-hue), var(--color-bg) 30%);
		max-width: 100%;
	}

	details[open].file summary.experiment:nth-of-type(n)::after {
		content: none;
	}

	.work-section:has(details:nth-of-type(n)[open]) details[open].file > summary.small {
		background-color: color-mix(in lab, var(--file-primary-hue), var(--color-bg) 30%);
		max-width: 100%;
		right: 0;
		left: 15cqw;
	}


	/* ////////////////////////////// */
	/* The content of each project is */
	/* ////////////////////////////// */
	details[open]::details-content {
		--file-primary-hue: color-mix(in var(--color-space, oklch),
			var(--file-primary-hue2) 90%,
			var(--file-primary-color) 90%
		);
		--file-primary-hue2: color-mix(in var(--color-space, oklch),
			hsl(calc(var(--hue-number, 213) / var(--file-index)), 25%, 68%),
			var(--file-primary-color) var(--file-primary-color-amount)
		);
		--file-line-color: color-mix(in var(--color-space, oklch), var(--file-primary-hue, black), rgb(0, 0, 0) 40%);
		--file-line-color2: color-mix(in var(--color-space, oklch),var(--file-primary-hue, var(--primary-gray-bg)),rgb(206, 44, 44) 15%);

		--bg-test2: color-mix(in var(--color-space, oklch), var(--file-primary-hue2) 90%, var(--file-primary-color) 90%);
		--bg-test: color-mix(in var(--color-space, oklch), var(--file-primary-hue2) 90%, var(--file-primary-color) 90%);
		--file-contrast-color: contrast-color(var(--file-primary-hue));

		position: absolute;
		inset-inline: 0;
		inset-block: 8% 0;
		display: grid;
		grid-template-columns: repeat(56, 1fr);
		grid-template-rows: repeat(38, 1fr);
		z-index: 10 !important;
		contain: layout size style;
		border-radius: var(--wc-radius);

		/* background-color: color-mix(in var(--color-space, oklch), var(--file-primary-hue), rgba(255, 255, 255, 0.466) 50%); */
		background-color: color-mix(in lab, var(--file-primary-hue), var(--color-bg) 30%);
	}

	details[open]:has(.experiment)::details-content {
		background-color: transparent;
	}

	/* ////////////////////// */
	/* work description section */
	/* //////////////////////// */
	details[open] .work-description {
		--_description-bg: #e5e5f7f4;

		grid-column: 5/ 18;
		grid-row: 5/-3;
		display: flex;
		flex-direction: column;
		width: 100%;
		height: 80%;
		padding: 1rem;
		border-radius: 5px;
		overflow-y: auto;
		overflow-x: hidden;
		z-index: 10;
		resize: both;
		box-shadow: rgba(68, 63, 43, 0.064) 0px 22px 10px;

		transition: transform 200ms
			linear(0, 0.297 6.8%, 0.515 13.8%, 0.686 22%, 0.812 31.6%, 0.895 42.6%, 0.949 56.4%, 1);
		animation: content-reveal 0.4s var(--transition-timing);
		container-type: inline-size;

		background-color: var(--_description-bg);
		background-blend-mode: overlay;
		background-position: center;
		background-repeat: repeat, no-repeat, repeat;

		@supports (corner-shape: superellipse(0)) {
			& {
				corner-shape: superellipse(-2);
			}
		}
	}

	.work-description h2 {
		flex: 0 1 fit-content;
		font-size: clamp(1.3rem, 5vw, 2.5rem);
		text-align: end;
		margin-bottom: 1rem;
	}

	.work-description .description-space {
		position: relative;
		flex: 1 1 30%;
		outline: solid 9px rgba(131, 131, 131, 0.045);
		outline-style: double;
		outline-offset: -1rem;
	}

	.work-description .description-info {
		flex: 1 1 30%;
		display: flex;
		flex-flow: column nowrap;
		justify-content: end;
		gap: 2%;
		margin-top: 1rem;
	}

	.work-description .description-info ul {
		display: flex;
		flex-flow: column nowrap;
		width: 100%;
		max-width: 400px;
		border-bottom: 1px solid var(--file-line-color);
		container-type: inline-size;
	}

	.work-description .description-info ul.collaborators li {
		display: flex;
		flex-flow: row nowrap;
		justify-content: center;
		margin-bottom: 2%;

		& > * {
			flex-basis: fit-content;
			text-transform: capitalize;
		}

		.collaborator-role {
			font-size: 0.88rem;
			font-weight: 200;
			align-self: center;
		}

		.collaborator-name {
			text-align: end;
			font-size: 1rem;
		}

		.list-line {
			flex: 1 1 auto;
			background-color: #000;
			background: #b3b39c;
			background: var(--file-line-color);
			margin-inline: 2%;
			border-radius: 5pc;
			height: 1%;
			min-width: 10px;
			align-self: center;
			justify-self: center;
		}

		@container (width < 200px) {
			justify-content: start;
			flex-direction: row-reverse;

			:nth-child(n) {
				align-items: end;
				text-align: end;
			}

			:nth-child(-n + 2) {
				display: none;
			}
		}
	}

	.work-description .description-info ul.tools {
		display: flex;
		flex-flow: row wrap;
		margin-top: 1%;
		background-color: color-mix(
			in var(--color-space),
			var(--file-primary-hue, var(--primary-gray-bg)),
			rgba(80, 80, 80, 0.167) 20%
		);
	}

	.description-info .tools.stamp {
		--stamp-radius: 20px;

		height: fit-content;
		padding: var(--stamp-radius);
		background-color: var(--primary-gray-bg);
		background-image: url('/works-assets/material-assets/Chris website12-2.avif');
		background-blend-mode: color-dodge;
		background-blend-mode: lighten;

		contain: paint layout;
		border: 2px solid var(--file-line-color2);
		mask:
			radial-gradient(40% 40%, #0000 50%, #000 3%) round var(--stamp-radius) var(--stamp-radius) /
				calc(2 * var(--stamp-radius)) calc(2 * var(--stamp-radius)),
			conic-gradient(#000 0 0) content-box;
	}

	.work-description .description-info ul.tools .tags {
		--hue-number: calc(213 * 900 * var(--tag-id, 13));
		--file-primary-hue: color-mix(
			in var(--color-space),
			hsl(calc(var(--hue-number, 213) / var(--file-index)), calc(25% + 1% * var(--tag-id, 1)), 48%),
			var(--file-primary-color) var(--file-primary-color-amount)
		);
		--tag-contrast-color: contrast-color(var(--file-primary-hue));
		flex: 0 1 auto;
		height: fit-content;
		width: fit-content;
		white-space: nowrap;
		font-size: 0.88rem;
		font-weight: 500;
		color: color-mix(in var(--color-space), var(--file-line-color) 60%, black 45%);
		border-radius: 50px;
		background-color: color-mix(in var(--color-space), var(--file-primary-hue), rgba(255, 255, 255, 0.566) 60%);
		padding: 0.3rem 0.8rem;
		margin-inline: 1%;
		margin-bottom: 2%;

		&:nth-child(-n + 3) {
			--_3tag-color:color-mix(in var(--color-space), var(--black), var(--file-primary-color) 20%);
			--tag-contrast-color: contrast-color(var(--_3tag-color));
			mix-blend-mode: multiply;
			mix-blend-mode: overlay;
			background-color: color-mix(
				in var(--color-space) longer hue,
				var(--file-primary-hue),
				color-mix(in var(--color-space) longer hue,
						hsl(calc(var(--hue-number) / var(--file-index)), 45%, 28%),
						var(--file-primary-color) 98%
					)
					96%
			);
			background-color: color-mix(in var(--color-space), var(--black), var(--file-primary-color) 50%);
			color: color-mix(in var(--color-space), var(--file-primary-hue), var(--tag-contrast-color) 80%);
			border: solid 2px color-mix(in var(--color-space), var(--file-primary-hue), rgba(255, 255, 255, 0.566) 60%);
		}
	}

	/* ////////////////////////////////////// */
	/* the section behind the work description */
	/* /////////////////////////////////////// */
	details[open]:has(.note .disabled) .work-description:not(.note) {
		min-height: 89%;
		overflow: visible;
	}

	details[open]:has(.work-description:not(.description-links):is(:hover,:focus-within), .move-description) .work-description.note {
		translate: 0.5rem;
		contain: none;
		transition: 200ms 20ms linear(0, 0.297 6.8%, 0.515 13.8%, 0.686 22%, 0.812 31.6%, 0.895 42.6%, 0.949 56.4%, 1);
		.description-space {
			overflow: visible;
			transform: translateX(4.5rem);
			outline: none;
			transition:	transform 250ms linear(0, 0.297 6.8%, 0.515 13.8%, 0.686 22%, 0.812 31.6%, 0.895 42.6%, 0.949 56.4%, 1);
		}
	}

	details[open] .work-description.note {
		--description-bg: #c9c9e3c9;

		grid-column: 5/ 18;
		grid-row: 5/-5;
		display: flex;
		height: 100%;
		border-radius: 5px;
		overflow: visible;
		z-index: 3;
		transition: translate 200ms linear(0, 0.297 6.8%, 0.515 13.8%, 0.686 22%, 0.812 31.6%, 0.895 42.6%, 0.949 56.4%, 1);
		animation: content-reveal 0.4s var(--transition-timing);
		container-type: inline-size;
		box-shadow: rgba(68, 63, 43, 0.064) 0px 22px 10px;
		background-color: #e5e5f70c;
		background-image: none;

		@supports (corner-shape: superellipse(0)) {
			& {
				corner-shape: superellipse(-2);
			}
		}
	}

	.work-description.note .description-space {
		display: flex;
		flex-flow: column nowrap;
		align-items: end;
		justify-content: start;
		gap: 1rem;
		transform: translateX(2rem);
		transition: transform 250ms
			linear(0, 0.297 6.8%, 0.515 13.8%, 0.686 22%, 0.812 31.6%, 0.895 42.6%, 0.949 56.4%, 1);
	}

	.work-description.note .description-space button {
		display: grid;
		place-items: center end;
		background-color: color-mix(in var(--color-space, oklch),
			var(--file-primary-hue, var(--primary-gray-bg)),
			rgba(255, 255, 255, 0.566) 80%
		);
		color: currentColor;
		width: 2.5rem;
		aspect-ratio: 1;
		border: none;
		cursor: pointer;
		&:hover {
			background-color: color-mix(in var(--color-space, oklch),
				var(--file-primary-hue, var(--primary-gray-bg)),
				rgba(255, 255, 255, 0.693) 80%
			);
		}

		&:nth-of-type(1) { margin-top: 20cqh; }

		:global(.lucide){	width: 3rem; scale:1.05;}
	}
	.work-description.note .description-space button.wavyBox {
		--s: 5px;  
		--w: 90px; 
		--file-primary-hue: color-mix(
			in var(--color-space),
			hsl(calc(var(--hue-number, 213) / var(--file-index)), calc(25% + 1% * var(--tag-id, 1)), 48%),
			var(--file-primary-color) var(--file-primary-color-amount)
		);

		
		width: round(var(--w),4*var(--s)); 
		aspect-ratio: 1;
		padding: var(--s);
		border: var(--s) solid #0000;
		box-sizing: border-box;
		/* background-color: color-mix(in var(--color-space), var(--file-primary-hue), rgba(255, 255, 255, 0.566) 60%); */
		/* background-color: var(--_description-bg); */
		border-radius: calc(2.2*var(--s)); /* for the image */
		mask: 
			radial-gradient(calc(sqrt(2)*var(--s)),#000 calc(100% - 1px),#0000),
			conic-gradient(#000 0 0) content-box,
			radial-gradient(calc(sqrt(2)*var(--s)),#0000 100%,#000 calc(100% + 1px)) 
			var(--s) var(--s) padding-box;
		mask-size: calc(var(--s)*4) calc(var(--s)*4);
}

	.work-description:where(.note).stamp {
		--stamp-radius: 11px;
		position: relative;
		height: fit-content;
		padding: var(--stamp-radius);
		z-index: 3;
		contain: layout;

		&::after {
			content: '';
			position: absolute;
			inset: 0;
			border-radius: inherit;
			background-color: var(--description-bg);
			padding: 1px;
			overflow: visible;
			z-index: -1;
			mask:
				radial-gradient(50% 50%, #0000 46%, #000 27%) round var(--stamp-radius)
					var(--stamp-radius) / calc(2 * var(--stamp-radius)) calc(2 * var(--stamp-radius)),
				conic-gradient(#000 0 0) content-box;
			mask-composite: intersect;
		}
	}

	.work-description:where(.note):has(.disabled).stamp::after {
		pointer-events: none;
		background-color: color-mix(in var(--color-space, oklch),
			var(--file-primary-hue, black),
			var(--description-bg) 80%
		);
	}

	.work-description.note .qr-container {
		flex: 0 1 fit-content;
		display: flex;
		gap: 1rem;
		align-items: end;
		justify-content: end;
		height: auto;
		min-width: fit-content;
		padding: 1%;
		margin-bottom: calc(var(--stamp-radius) / 2);
		border: solid 1px rgba(0, 0, 0, 0.179);
		border-radius: var(--stamp-radius) var(--stamp-radius) 0 var(--stamp-radius);
		background-color: color-mix(
			in oklch,
			var(--file-primary-hue, var(--primary-gray-bg)),
			rgba(255, 255, 255, 0.566) 60%
		);

		img {
			width: 7.6rem;
			height: auto;
			aspect-ratio: 1;
		}

		p {
			font-size: 0.88rem;
			padding: 2%;
		}

		.qr-btn {
			display: none;
		}
	}

	.work-description:where(.note) .description-links {
		--_link-contrast-color: contrast-color(var(--_link-color), var(--file-primary-hue));
		flex: 0 1 10%;
		display: flex;
		gap: 1rem;
		align-items: end;
		justify-content: end;

		@container (width < 200px) {
			justify-content: start;
		}

		& :nth-child(n) {
			display: flex;
			align-items: center;
			justify-content: center;
			font-size: 1.125rem;
			font-weight: 500;
			text-wrap: nowrap;
			color: color-mix(in var(--color-space), var(--file-primary-hue) 10%, rgba(33, 15, 15, 0.932) 100%);
			border: solid 1px rgba(0, 0, 0, 0.179);
		}

		a.link-btn {
			--_link-color: color-mix(in var(--color-space) longer hue,var(--file-primary-hue, var(--description-bg)),color-mix(in hsl shorter hue,hsl(calc(var(--hue-number) / var(--file-index)), 85%, 88%),var(--file-primary-color) 98%)64%);
			--_link-contrast-color: contrast-color(var(--_link-color));
			flex: 1 1 60%;
			height: 100%;
			padding: 0.5rem 1rem;
			border-radius: 10px;
			font-weight: 300;
			font-size: 1.3rem;
			letter-spacing: .5cqw;			
			color:color-mix(in var(--color-space) , var(--_link-contrast-color), var(--file-primary-hue) 10%);
			background-color:var(--_link-color) ;

			@supports (corner-shape: superellipse(0)) {
				& {
					border-radius: 100%;
					corner-shape: superellipse(3);
				}
			}
		}

		button.qr-btn {
			flex: 0 1 fit-content;
			display: grid;
			place-items: center;
			height: 111.5%;
			min-width: 22%;
			width: 100%;
			border-top: none;
			border-radius: 0 0 var(--stamp-radius) var(--stamp-radius);
			background-color: color-mix(in var(--color-space),var(--file-primary-hue, var(--primary-gray-bg)),#ffffff90 60%	);
			cursor: pointer;
			z-index: 4;

			:global(.lucide) {
				color: color-mix(in var(--color-space), var(--_link-contrast-color,var(--black)), var(--file-primary-color) 50%);
				scale: 1.1;
			}

			@supports (corner-shape: superellipse(0)) {
				& {
					border-radius: 0 0 10pc 10pc;
					corner-shape: superellipse(2.5);
				}
			}
		}

		.disabled {
			opacity: 0.5;
			translate:0 -100%;
			pointer-events: none;
		}
	}

	/* //////////// */
	/* work assets */
	/* large content scroll section */
	/* //////////////////////////// */

	details[open] .work-assets {
		--file-primary-hue: color-mix(
			in var(--color-space),
			hsl(calc(213 * 680 / var(--file-index)), 0%, 80%),
			var(--file-primary-color) 20%
		);
		--file-primary-hue2: color-mix(
			in var(--color-space),
			hsl(calc(213 * 701 / var(--file-index)), 55%, 98%),
			var(--file-primary-color) 75%
		);
		--file-assets-background: color-mix(
			in var(--color-space),
			var(--file-primary-hue),
			rgba(255, 255, 255, 0.073) 85%
		);
		--workassets-contrast-color: color-mix(in var(--color-space), var(--file-contrast-color),var(--file-primary-hue) 30%);

		--s: 60px; /* control the size of the grid */
		--t: 2px; /* the thickness */
		--grid-line-color: color-mix(in var(--color-space), var(--file-line-color2), var(--color-text) 20%);
		--grid-color:transparent 25%, color-mix(in var(--color-space), var(--grid-line-color) 10%, transparent 70%) 0%;
		--color-space: oklch;

		grid-column: 1/ -1;
		grid-row: 1/-1;
		display: flex;
		flex-direction: column;
		width: 100%;
		height: 100%;
		padding-block: 30cqh 7cqh;
		overflow-y: auto;
		overflow-x: hidden;
		contain: style;
		border-radius: var(--wc-radius);
		container-type: inline-size;
		background:
			conic-gradient(from 0deg at var(--t) var(--t), var(--grid-color)) 0 0 / var(--s) var(--s),
			linear-gradient(
				90deg,
				transparent 25%,
				color-mix(in var(--color-space) longer hue, var(--file-primary-hue), rgba(255, 255, 255, 0.126) 88%) 53%,
				color-mix(in var(--color-space) longer hue, var(--file-primary-hue), rgba(255, 255, 255, 0.092) 77%),
				color-mix(in var(--color-space) longer hue, var(--file-primary-hue), rgba(255, 255, 255, 0.074) 88%) 73%,
				transparent 85%
			);

		scrollbar-color: color-mix(in var(--color-space), var(--file-primary-color), transparent 55%) transparent;
		scrollbar-color: color-mix(in var(--color-space), var(--file-assets-background), white 15%) transparent;
		scroll-timeline: --work-assets-timeline;

		& > * {
			padding-left: var(--content-assets-left-gap, 10cqw);
			scrollbar-width: none;
			animation: content-reveal 0.4s var(--transition-timing);
		}

		&::first-letter {
			text-transform: capitalize;
		}
	}

	details[open] .work-assets > .work-description {
		display: none;
	}

	details[open]:has(.move-description) .work-assets > *.content-block {
		padding-left: 33cqw;
		transition: 200ms 100ms
			linear(0, 0.297 6.8%, 0.515 13.8%, 0.686 22%, 0.812 31.6%, 0.895 42.6%, 0.949 56.4%, 1);
	}

	details[open] .asset-border {
		position: absolute;
		inset-block: 0;
		height: 100%;
		width: auto;
		backdrop-filter: blur(3px);
		z-index: 2;
		pointer-events: none;
		contain: style paint;

		&.b-left {
			left: 0;
			backdrop-filter: blur(6px);
			border-radius: var(--wc-radius) 0 0 var(--wc-radius);
			border-color: peru;
			mask: linear-gradient(to right, var(--file-primary-hue) -2% 50%, transparent 70% 100%);
		}

		&.b-right {
			padding-left: 0;
			right: 0;
			border-radius: 0 var(--wc-radius) var(--wc-radius) 0;
			border-color: yellow;
			min-width:var(--content-assets-right-gap);
			mask: linear-gradient(to left, var(--file-primary-hue) -2% 35%, transparent 65% 100%);
		}

		&.b-bottom {
			inset-block: unset;
			bottom: 0;
			height: 10%;
			width: 100%;
			border-radius: 0 0 var(--wc-radius) var(--wc-radius);
			border-color: blue;
			mask: linear-gradient(to top, var(--file-primary-hue) -4% 10%, transparent 50% 100%);
		}
	}

	details[open]:has(.move-description) .b-left {
		transition: inherit;
		mask: linear-gradient(to right, var(--file-primary-hue) -2% 10%, transparent 25% 100%);
	}

	details[open]:has(.experiment) .work-assets {
		--s: 110px; /* control the size of the grid */
		--n: 2; /* control the granularity */
		--t: 1.6px; /* the thickness */
		--g: 20px;
		--grid-color:
			color-mix(in var(--color-space), var(--grid-line-color) 20%, transparent 70%) 25%, transparent 25%;

		background:
			conic-gradient(at var(--g) var(--t), var(--grid-color))
				calc((var(--s) / var(--n) - var(--g) + var(--t)) / 2) 0 / calc(var(--s) / var(--n)) var(--s),
			conic-gradient(from 180deg at var(--t) var(--g), var(--grid-color)) 0
				calc((var(--s) / var(--n) - var(--g) + var(--t)) / 2) / var(--s) calc(var(--s) / var(--n));
	}

	/* ///////////////////// */
	/* content block styling */
	/* //////////////////// */
	.work-assets .content-block:nth-of-type(n) {
		position: relative;
		display: flex;
		flex-direction: column;
		margin-bottom: 4cqh;
		overflow: visible;

		contain: layout style paint;
		container-type: inline-size;
		scroll-snap-align: center;
		scroll-snap-stop: normal;


		&:nth-of-type(1),
		&:nth-last-of-type(1) {
			margin: 0;
			padding-block: 0;
		}
	}

	.work-assets .content-block :global(h2) {
		font-weight: bold;
		font-size: inherit;
		line-height: 1.5;
		margin-bottom: 1rem;
		font-size: clamp(0.9rem, 4vw, 1.3rem);
		color: var(--color-text);
		color: color-mix(in var(--color-space),var(--color-text, #ffffffc7),var(--file-primary-color) 50%);
	}

	.work-assets .content-block :global(p) {
		line-height: 1.5;
		font-size: clamp(0.9rem, 4vw, 1.3rem);
		color: var(--color-text);

		max-width: 75cqw;
		width: 80ch;
		margin-bottom: 1rem;
		transition: background-color 200ms ease 2s;

		&:not(a)::selection {
			color: var(--black);
		}
	}

	.work-assets .content-block:nth-of-type(1) > p:nth-child(1) {
		margin-bottom: 5rem;
	}

	.work-assets :global(.content-block a) {
		font-size: clamp(0.9rem, 4vw, 1.3rem);
		font-style: italic;
		line-height: 1.5;
		color: color-mix(in var(--color-space), var(--color-text) 80%, var(--workassets-contrast-color, #87b7eb) 10%);
		text-decoration:underline dotted;
		text-underline-offset: 6px;
		width: fit-content;
		cursor: pointer;
		overflow-y: visible;

		&::selection {
			color: var(--black);
			background-color: rgba(255, 255, 255, 0.459);
		}

		&:hover {
			color: color-mix(in var(--color-space), var(--file-primary-color) 50%, var(--workassets-contrast-color, #87b7eb) 90%);
			text-decoration-thickness: 3px ;
			transition: 180ms ease;
		}
	}

	.work-assets :global( .content-block > ul) {
		display: block flex;
		flex-flow: column nowrap;
		width: auto;
		min-height: fit-content;
		gap: 1rem;
		font-size: clamp(0.9rem, 6vw, 1.4rem);
		list-style:disc;
		list-style-position: inside;
		container-type: block-size;
	}

	.work-assets :global( .content-block > ul.flat-list) {
		flex-flow: row wrap;
		max-width: 77cqw;
		list-style: none;
		container-type: inline-size;
	}
	
	.work-assets :global( .content-block :is(li,.pill)),.content-block :is(li,.pill) {
		--_pill-hue: var(--file-primary-color);
		--pill-padding: clamp(7px, 36.5px - 2cqw, 21.5px);
		--_pill-color2: color-mix(in var(--color-space),
			var(--_pill-hue, #ffffffc7),
			color-mix(in lab, var(--color-bg), #ffffff98 50%) 70%
		);

		font-size: clamp(0.9rem, 4vw, 1.3rem);
		text-align: start;
		place-content: center;
		min-width: fit-content;
		max-width: fit-content;
		min-height: 3rem;
		padding-inline: var(--pill-padding);
		border-radius: var(--pill-radius);
		
		border: solid 3px var(--_pill-hue);
		border-color: color-mix(in var(--color-space),
			var(--_pill-hue, #ffffffc7) 70%,
			 #ffffff98  80%
		);
		color: color-mix(
			in var(--color-space),
			black 60%,
			var(--_pill-hue, var(--black)) 80%
		);
		background-color: color-mix(in var(--color-space),
			var(--_pill-hue, #ffffffc7),color-mix(in var(--color-space), 
			var(--file-primary-hue), #ffffff98 30%) 80%
		);
		background-color: color-mix(in var(--color-space),
			var(--_pill-hue, #ffffffc7),
			color-mix(in var(--color-space),var(--file-primary-hue), #ffffff98 30%) 90%
		);

		&::first-letter {
			text-transform: uppercase;
		}
	}

	.work-assets :global( .content-block > ul.flat-list :is(li,.pill)) {
		--r-flat: 8px; 
		border-radius:calc(var(--r-flat) * 2.8 + 1px) ;
		border: none;
		box-sizing: content-box;
		padding-block: var(--r-flat);
		mask: 
			linear-gradient(#000 0 0) no-repeat
			50%/calc(100% - 2*var(--r-flat)) calc(100% - 1*var(--r-flat)), 
			radial-gradient(farthest-side,#000 97%,#0000) 
			0 0/calc(2*var(--r-flat)) calc(2*var(--r-flat)) round;
	}

	.work-assets :global(.content-block :is(li,.pill):has(:is(button,a))){
		--file-pill-color:attr(data-file-pill-color,var(--black));
		box-shadow: black 0 5px 15px -10px;
		transition: 150ms ease;

		&:hover {
			box-shadow: 
			black 0 5px 11px -10px,
			inset 0 0 0 1px color-mix(in var(--color-space), var(--file-pill-color,var(--black)) 80%, transparent 20%);
		}

		&:active{
			transform: scale(1.01, 0.94);
			box-shadow: 
			black 0 2px 9px -10px,
			inset 0 0 0 1px color-mix(in var(--color-space), var(--file-pill-color,var(--black)) 80%, transparent 20%);
		}

		&:nth-last-child(1) { margin-bottom: 2rem;}

		&::marker {	color: var(--file-pill-color);}
	}

	.work-assets :global(.content-block :is(li,.pill) :is(button,a)) {
		font-style: italic;
		font-size: inherit;
		color: inherit;
		border: none;
		text-decoration: none;
	}

	.work-assets :global(.content-block :is(li,.pill):has(:is(button,a):hover)) {
		transition: translate 250ms ease;
		color: color-mix(in var(--color-space), var(--file-pill-color,var(--black)) 90%, var(--black) 30%);
		backdrop-filter: blur(4px);
	}

	.work-assets :global( .content-block li::marker) {
		margin-right: 0;
	}

	.work-assets :global( .content-block [data-open-file]) {
		--file-index: attr(data-open-file);
		max-width: 40ch;
		width: fit-content;
		background-color: transparent;
		color:currentColor;
		border: dotted 2px var(--file-pill-color,currentColor) ;
		padding: .2% 5px;
		border-radius: 5px;
		font-size: inherit;
		cursor: pointer;
	}

	/* has no img */
	.work-assets .content-block:has(p:nth-child(n)):has(p:nth-last-child(1)) {
		p {
			color: var(--color-text);
		}
	}

	/* block has text and image */
	:global(.work-assets .content-block:has(p ~ .asset-img-ctnr)) {
		width: 100%;
		padding-block: 2%;
		flex-direction: unset !important;
		flex-wrap: wrap;

		p {
			flex: 0 1 fit-content;
			max-width: 35ch;
			margin-bottom: 2%;
			margin-right: 1%;
		}

		p ~ .asset-img-ctnr {
			flex-basis: 90%;
			align-self: end;
			justify-self: end;
		}

		p:nth-of-type(n) + p ~ .asset-img-ctnr {
			flex: 1 2 100%;
		}
	}

	/* block with image container */
	:global(.work-assets .content-block .asset-img-ctnr) {
		position: relative;
		display: flex;
		place-content: center;
		justify-content: center;
		align-items: center;
		min-width: 30cqw;
		min-height: 40cqh;
		border-radius: 1pc;
		aspect-ratio: 16/9;
		background: transparent;
		border: none;
		transition: 0.4s linear(0, 1.098 20.8%, 0.99 54.8%, 1);

		overflow: hidden;
		container-type: inline-size;

		background-color: var(--file-primary-hue);

		:global(img) {
			object-fit: cover;
			object-position: 100% 100%;
			width: 100cqw;
			height: auto;
		}

		@supports (corner-shape: superellipse(0)) {
			& {
				border-radius: 90%;
				corner-shape: superellipse(3);
			}
		}
	}

	/* block has only one image */
	.content-block:nth-of-type(n):has(.asset-img-ctnr:first-child:nth-last-of-type(1)) {
		:global(.track-container){	overflow: visible;}
		:global(.track){	margin-right: 24%;	}
		:global(.asset-img-ctnr) {
			max-width: 100%;
			width: 90cqw;
			height: auto;
			outline: #ffffff93 2px solid;
			outline-offset: -2px;
			margin-bottom: 3rem;
		}

		@container (width < 500px) {
			.asset-img-ctnr{
				min-height: fit-content !important;
			}			
		}	
	}

	/* block has multiple images */
	.content-block:has(.asset-img-ctnr:nth-child(2n)):has(.asset-img-ctnr:nth-last-child(1)) ,
	.content-block:has(.asset-img-ctnr:nth-child(2n)):has(.asset-img-ctnr:nth-last-child(2)):has(:global(.controls)) {
		flex: 1 0 auto;
		position: relative;
		
		padding-block: 0 calc(var(--carousel-bottom-gap, 0));
		padding-left: 0;
		margin-bottom: 3rem;
		gap: 1rem;		

		overflow-y: visible;
		overflow-x: visible;
		contain: style ;
		anchor-name: --block;
		overscroll-behavior-x: contain;

		:global(.track) {
			padding-inline: var(--content-assets-left-gap, 43cqw) var(--content-assets-right-gap, 20%) ; 
		}

		/* :global(.controls) {
			animation: assets-scroll-button linear both;
			animation-timeline: view();
			animation-range-start: contain;
			animation-range-end: 75cqh;
		} */

		:global(.asset-img-ctnr) {
			scroll-snap-stop: always;
			scroll-snap-align: start;
			outline: #ffffff93 2px solid;
			outline-offset: -2px;
			min-height: 2rem;
			width: 30cqw;
			width: 20cqw;
			cursor: nw-resize;
			cursor: zoom-in;
		}

		:global(.asset-img-ctnr:nth-last-of-type(1)) {
			margin-right: 24%;
		}


		@supports not selector(::scroll-button(*)) {
			scroll-snap-type: none;
			scrollbar-width: thin;
			padding-bottom: 2rem;
		}
	}	

	.work-assets button.show-info {
		all: unset;
		position: fixed;
		display: none;
		place-content: center;
		width: 20px ;
		height: 20px ;
		aspect-ratio: 1/1;
		border-radius: 50%;
		bottom: .5rem;
		right: .5rem;
		border: solid 2px;
		padding: 10px;
		background-color: color-mix(in var(--color-space), var(--black), var(--file-primary-color) 50%);
		color: var(--file-primary-color);
		z-index: 10;

		&:active{
			border-width: 2px;
			transform: scale(1.09, 0.9);
		}
	}

	/* //////////////// */
	/* sticker styling */
	/* /////////////// */
	.cover-content {
		transition:
			0.4s var(--transition-timing) 1s,
			box-shadow 0s,
			filter 0.4s,
			background-color 0s;

		&:not(.text) {
			display: grid;
			place-content: center;
			padding: 0;
		}

		&:nth-child(1) {
			position: absolute;
			bottom: 5%;
			right: 5%;
			font-size: clamp(4rem, 15vw, 5rem);
			color: rgba(0, 0, 0, 0.156);
			/* both good */
			text-shadow: 3px 2px 3px rgba(255, 255, 255, 0.2);
			text-shadow: 1px 3px 3px rgba(255, 255, 255, 0.5);
		}

		&:nth-child(1).error{
			position: absolute;
			top: 0%;
			/* background-color: transparent; */
			background-color: red !important;
			/* inset:0; */
			/* width: fit-content; */
			/* height: fit-content; */
			/* font-size: 3rem; */
		}

		&.no-files{
			bottom:auto;
			left: 0%;
			color: var(--color-text);
			z-index: 20;
		
		}
	}

	/* //////////////// */
	/* utility classes */
	/* /////////////// */

	.sticker-label {
		--sticker-shadow-color: color-mix(
			in oklab,
			var(--tritary-color) 30%,
			rgba(21, 20, 20, 0.501) 80%
		);
		--sticker-shadow-color2: color-mix(
			in oklab,
			var(--tritary-color) 60%,
			rgba(21, 20, 20, 0.216) 50%
		);

		position: absolute;
		font-size: 1rem;
		font-weight: lighter;
		color: color-mix(in var(--color-space), rgb(0, 0, 0), var(--sticker-color, transparent) 10%);
		background-color: var(--sticker-color);
		border-radius: 15px;
		padding: 3ex 2ex;
		margin: 10px 30px;
		min-width: var(--sticker-width, 30cqw);
		min-height: var(--sticker-height, 20cqh);
		top: var(--sticker-top, 5%);
		transform: rotate(var(--sticker-rotation, 0deg));
		transform-origin: top center;
		filter: drop-shadow(0.5px 0.5px 1px var(--sticker-shadow-color))
			drop-shadow(0.5px 12px 10px var(--sticker-shadow-color2));

		@supports (corner-shape: superellipse(0)) {
			& {
				corner-shape: superellipse(3);
			}
		}
	}

	.show-qr-links {
		transform: translate(-3cqw, -7cqh);
		filter: blur(0px) brightness(0.8);
		contain: paint;
	}

	.show-qr-qr {
		transform: translate(0, 7cqh);
		filter: brightness(1.1);
		contain: paint;
	}

	.file.jump.jump.jump {
		--_delay: calc(2s / var(--total-work, 1) * var(--file-index));
		--_delay: calc(1s / var(--total-work, 1) * (var(--file-index)));
		z-index: calc(10 - var(--file-index));
		opacity: 0;
		animation: jump 2s ease var(--_delay) infinite ;
		animation: jump 450ms var(--_delay) forwards steps(3, end);
		animation-timing-function: linear(
			0,
			0.029 1.6%,
			0.123 3.5%,
			0.651 10.6%,
			0.862 14.1%,
			1.002 17.7%,
			1.046 19.6%,
			1.074 21.6%,
			1.087 23.9%,
			1.086 26.6%,
			1.014 38.5%,
			0.994 46.3%,
			1
		);
	}

	.loading.loading summary {
		--_delay: calc(3.5s / var(--total-work, 6) * (var(--file-index)));
		--file-primary-hue: var(--color-bg);
		opacity: 0;
		border: solid 1px color-mix(in lab, var(--file-primary-hue), var(--color-text) 30%);
		color: color-mix(in lab, var(--tritary-color), var(--color-bg) 80%);
		background-color: color-mix(in var(--color-space), var(--tritary-color) 80% , var(--color-text) 20%);
		pointer-events: none;
		animation: loading 3.2s var(--_delay) infinite steps(4, end);

		animation-timing-function: linear(
			0,
			0.029 1.6%,
			0.123 3.5%,
			0.651 10.6%,
			0.862 14.1%,
			1.002 17.7%,
			1.046 19.6%,
			1.074 21.6%,
			1.087 23.9%,
			1.086 26.6%,
			1.014 38.5%,
			0.994 46.3%,
			1
		);
		/* &*:hover {
			animation-play-state: paused;
			animation-name: none;
		} */

		&.experiment.experiment{
			max-width: 100% ;
		}
	}

	.big-asset.big-asset.big-asset.big-asset {
		min-width: 100%;
		min-width: 55cqw;
		aspect-ratio: 16/9;

		article.asset-img-ctnr {
			cursor: zoom-out !important;
		}

		/* :nth-child(1) {
			opacity:0.5;
			scale: 2;
		} */
	}

	.move-description {
		transform: translate(-25cqw, 0) rotate(-5deg) !important;
	}

	.grid-lines {
		--s: 40px; /* control the size of the grid */
		--t: 2px; /* the thickness */

		background: conic-gradient(from 90deg at var(--t) var(--t), #0000 25%, #556270 0) 0 0 / var(--s)
			var(--s) !important;
	}

	.grid-dotted-lines {
		--s: 80px; /* control the size of the grid */
		--n: 4; /* control the granularity */
		--t: 2px; /* the thickness */
		--g: 10px; /* the gap between dashes */

		--grid-color: #556270 25%, #0000 0;
		background:
			conic-gradient(at var(--g) var(--t), var(--grid-color))
				calc((var(--s) / var(--n) - var(--g) + var(--t)) / 2) 0 / calc(var(--s) / var(--n)) var(--s),
			conic-gradient(from 180deg at var(--t) var(--g), var(--grid-color)) 0
				calc((var(--s) / var(--n) - var(--g) + var(--t)) / 2) / var(--s) calc(var(--s) / var(--n));
	}

	/* Animation for content reveal */
	@keyframes content-reveal {
		from {
			opacity: 0;
			transform: translateY(20px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@supports (animation-timeline: view()) {

		@keyframes assets-scroll-button {
			from {
				opacity: 0.2;
				transform: translate(0, 7px);
				filter:blur(2px);
			}
			15%,
			95% {
				opacity: 1;
				transform: translate(0% ,0 );
				filter: blur(0);
			}
			to {
				filter:blur(5px);
				/* transform: translate(10%, 47% ); */
				opacity: 0.2;
			}
		}
	}

	@keyframes jump {
		0%,
		30% {
			opacity: 0;
			pointer-events: none;
		}
		80% {
			pointer-events: none;
		}
		100% {
			opacity: 1;
			z-index: calc(10 - var(--file-index));
		}
	}

	@keyframes loading {
		0%,
		45% {
			opacity: 1;
		}
		6%{
			filter: brightness(.95);
		}
		100% {
			z-index: calc(10 - var(--file-index));
		}
	}

	@media screen and (max-width: 950px) {

		:root{
			--content-assets-left-gap: 10cqw;
			--content-assets-right-gap: 35cqw;
		}

		:global(.mainContain:has(#works details[open])) {
			padding-inline: 1dvw;
		}

		.work-section:where(:focus-within, :focus, :active) {
			all: unset;
		}

		.work-assets button.show-info{
			display: grid;
		}

		.work-section details.work-cover :is(summary, ::details-summary) {
			--move: calc(50dvh + 1dvw * var(--total-work));
			top: var(--move);

			&:nth-child(n) :global(:nth-child(n):not(.text)) {
				display: none;
			}

			@starting-style {
				--move: calc(20dvh + 1dvw * var(--total-work));
			}
		}

		.work-section details.file :is(summary, ::details-summary) {
			--move: calc(46vh + (-43vh * (var(--file-index) / var(--total-work, 1))));
		}

		/* small files/projects */
		.work-section details.file :is(summary.experiment, ::details-summary.experiment) {
			max-width: calc(14cqw * var(--total-work) + 30px * tan(var(--file-index)) );
		}

		details.file:nth-of-type(n):is(:active, :focus) :is(summary, ::details-summary) {
			--hover-file-top: 0px;
			background-color: color-mix(
				in var(--color-space),
				var(--file-primary-hue),
				rgba(255, 255, 255, 0.466) 40%
			);
			transform: rotate(0deg) translate(0);
			transition-property: top, left, rotate, height;
			transition:	300ms var(--transition-timing),box-shadow 0s,filter 0s,transform-origin 0s;cursor: pointer;

			@container (width < 950px) {
				transform-origin: bottom left;
				left: calc(3.5dvw - (var(--file-index) * 5px));
			}

		}

		details.file summary.experiment:nth-of-type(n)::after {
			content: none;
		}

		details.file summary.experiment:nth-of-type(n):hover::after {
			top: 0rem;
		}

		/* .work-section:where(:focus-within,:focus-visible,:hover,.Orderedlist-container:is(:hover, :focus-within)),
		.work-section:where(:focus-within, :focus) {

		details.file :is(summary, ::details-summary.experiment),
		details.file:is(:focus-within) summary.experiment {
			max-width: 100%;
		
		}
		} */

		.work-section:has(details:nth-of-type(n)[open]) details.file > summary {
			--_fold: 32px;
			top: -4%;
			left: 0%;
			right: 0;
			bottom: -4%;
			.small-description {	display: none;	}
		}

		details[open]::details-content {
			top: 5%;
			bottom:-2%;
			inset-inline: 1.5%;
			overflow: visible;
		}

		details[open] > .work-description {
			grid-column: 3/ -3;
			grid-row: 2 / span 29;
			translate: -130%;
			display: flex;
			max-width: 320px;

			@starting-style {
				translate: -130% -10%;
			}
		}

		details[open] .work-assets > .work-description {
			min-height: 20cqh;
			padding: 0;
			padding-inline: 2%;
			order: 3;
		}

		details[open] > .work-description.note {
			grid-column: 3/ -3;
			grid-row: 2 / span 31;
			flex-flow: row;
			justify-content: end;
			align-items: end;
			gap: 2%;
			opacity: 1;
		}

		.work-description.note.stamp::after {
			--stamp-radius: 15px;
		}

		.work-description.note > :nth-child(n) {
			flex: 1 1 auto;
			min-height: fit-content;
			margin: 0;
			height: 20%;
		}

		details[open]:has(.work-description:not(.description-links):is(:hover,:focus), .move-description) .work-description.note {
			overflow: visible;
			contain: none;
			translate:0;
			transition: none ;
			.description-space {
				transform: none ;
			}
		}

		details[open] .work-description.note.stamp .description-space {
			display: none;
		}

		.work-description.note.stamp .description-links {
			:is(a, button) {
				flex: 0 1 100%;
				max-width: 20cqw;
			}

			.qr-btn {
				border-radius: var(--stamp-radius);
				display: none;
			}

			.link-btn {
				max-width: 100%;
				border-radius: 30px ;
				max-height: 10cqh;
			}

			@supports not (corner-shape: superellipse(0)) {
				.link-btn {				
					border-radius: 10px ;
				}
			}
		}

		.work-description.note .qr-container {
			display: none;
			position: relative;
			max-width:fit-content;
			align-items: start;
			justify-content: start;
			border-radius: inherit;
			border-radius: 10px ;
			max-height: 2rem;

			img {
				max-width: 9cqh;
				opacity: 1;
			}
			p {
				display: none;
			}
		}

		.work-description.note .qr-container .qr-btn {
			display: block;
			position: absolute;
			inset: 0;
			background-color: transparent;
			border: none;
		}

		/* main content */
		details[open] .work-assets {
			grid-column: 1/ -1;
			grid-row: 1/-1;
			scroll-snap-type: none;
			padding-block: 2cqh 7cqh;

			& > *.content-block {
				--content-padding: 10cqw;
				padding-left: var(--content-padding);
				scrollbar-width: none;
				animation: content-reveal 0.4s var(--transition-timing);
			}

			& > .content-block:nth-of-type(1) {
				padding-top: 25cqh;
			}
		}

		details[open]:has(.move-description) .work-assets > *.content-block {
			--content-padding: 10cqw;
			padding-left: var(--content-padding);	
		}

		.work-assets .content-block p {
			max-width: calc(100cqw - 2 * var(--content-padding));
		}

		.work-assets .content-block img {
			min-width: 100%;
			width: 400px;
			height: auto;
			border-radius: 50px;
		}

		.work-assets .content-block .asset-img-ctnr{
			border-radius: var(--wc-radius);
			border-radius: 13pt;
			min-height: fit-content ;
			min-width: 50dvw;
		}

		.content-block	.asset-img-ctnr > :nth-child(n){
			height: fit-content;
			/* height: 23cqh; */
			width: auto;
		}

		.content-block	.asset-img-ctnr > :nth-child(n) img{
			border-radius: inherit;
			max-height: 100%;
			height: fit-content;
			height: 100%;
			width: 100%;
			object-position: center;
			object-fit: contain;
		}

		.content-block:has(.asset-img-ctnr:nth-child(2n)):has(.asset-img-ctnr:nth-last-child(1)) ,
		.content-block:has(.asset-img-ctnr:nth-child(2n)):has(.asset-img-ctnr:nth-last-child(2)):has(:global(.controls)) {
			margin-bottom: 2rem;
			gap: 20px;

			:global(.track) {
				padding-inline: var(--content-assets-left-gap, 43cqw) var(--content-assets-right-gap, 20%) ; /* Allow first/last image to be centered */
			}
		}

		details[open] .work-assets :is(.b-left.b-left, .b-right.b-right) {
			display: none;
		}

		:global(body:has(.menu-container.active)) .work-section details.work-cover :is(summary, ::details-summary){
			top:0 !important;

			&:nth-child(n) :global(:nth-child(n):not(.text)) {
				display: block;
			}

		}

		/* utils */

		.show-qr-links {
			transform: translate(0 ,0);
			filter: blur(0px) brightness(0.8);
			translate: 0% !important;
		}

		.show-qr-qr {
			transform: translate(0 ,0) ;
			translate: 0% !important;
		}

		.move-description {
			transform: translateX(0%) rotate(0) !important;
			translate: 0% !important;
		}

		.big-asset.big-asset.big-asset.big-asset {
			min-width: 89vw;
			aspect-ratio: 16/9;

			article.asset-img-ctnr {
				cursor: zoom-out !important;
			}

			/* :nth-child(1) {
				opacity:0.5;
				scale: 2;
			} */
		}

	}

	@media (height < 700px) and (width >= 950px) {

		.work-section details.file :is(summary, ::details-summary),
		details.file:is(:focus-within) summary {
			--move: calc(46vh + (-43vh * (var(--file-index) / var(--total-work, 1))));
			/* --move-all:170cqw; */
		}

		details[open] .work-description .description-links {
			display: none;
		}

		details.file summary.experiment:nth-of-type(n):hover::after {
			top: 0rem;
		}

		details[open] .work-description,
		details[open]:has(.experiment) .work-description {
			/* translate: min(-100%,-30dvw) -25%; */
			translate: -10dvw 0%;
			width: 300px;
			height: 60dvh;
			max-height: 80dvh;

			&.note{
				/* translate: min(-100%,-30dvw) 0; */
				translate: inherit 0;
				width: 300px;
				height: 60dvh;
			}
		}

		details[open]:has(.work-description:not(.description-links):is(:hover,:focus-within), .move-description) .work-description.note {
			translate: -10dvw 0 ;
		}

		.show-qr-links.show-qr-links {
			transform: translate(0 ,0);
			filter: blur(0px) brightness(0.8);
			translate: 0% ;
		}

		.show-qr-qr.show-qr-qr {
			transform: translate(0 ,0);
			translate: 0% ;

		}

	}

	@media screen and (max-width: 450px) {
		.work-section details.file :is(summary.experiment, ::details-summary.experiment) {
			max-width: 100%;
		}

			.work-section:where(:focus-within,:focus-visible,:hover,.Orderedlist-container:is(:hover, :focus-within)),
			.work-section:where(:focus-within, :focus) {

			details.file :is(summary.experiment, ::details-summary.experiment),
			details.file:is(:focus-within) summary.experiment {
				max-width: unset !important ;
			}
		}		
	}
</style>
