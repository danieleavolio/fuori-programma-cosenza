<script lang="ts">
  import CinemaGuide from '../../../lib/CinemaGuide.svelte';
  let { data } = $props();
</script>

<CinemaGuide {data} />
