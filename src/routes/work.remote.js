import { query } from '$app/server';
import { load } from './olldserver';

export const next = query(async () => {
	const { projects } = await load();
	return await projects;
});
