<script lang="ts">
  let { title, description, canonical, image, imageAlt, type = 'website', robots = 'index, follow, max-image-preview:large' }: {
    title: string;
    description: string;
    canonical: string;
    image?: string;
    imageAlt?: string;
    type?: 'website' | 'video.movie';
    robots?: string;
  } = $props();
  const imageType = $derived(image && new URL(image).pathname.endsWith('.png') ? 'image/png' : 'image/jpeg');
</script>

<svelte:head>
  <title>{title} | Fuori programma</title>
  <meta name="description" content={description} />
  <meta name="robots" content={robots} />
  <link rel="canonical" href={canonical} />
  <meta property="og:type" content={type} />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={description} />
  <meta property="og:url" content={canonical} />
  {#if image}
    <meta property="og:image" content={image} />
    <meta property="og:image:secure_url" content={image} />
    <meta property="og:image:type" content={imageType} />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content={imageAlt} />
  {/if}
  <meta name="twitter:card" content={image ? 'summary_large_image' : 'summary'} />
  <meta name="twitter:title" content={title} />
  <meta name="twitter:description" content={description} />
  {#if image}
    <meta name="twitter:image" content={image} />
    <meta name="twitter:image:alt" content={imageAlt} />
  {/if}
</svelte:head>
