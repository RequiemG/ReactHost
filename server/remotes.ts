import { randomUUID } from 'node:crypto';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { RemoteConfig } from '../src/remoteConfig';

class RequestError extends Error {
    constructor(readonly status: number, message: string) {
        super(message);
    }
}

async function readRemote(request: IncomingMessage): Promise<RemoteConfig> {
    const contentType = request.headers['content-type']?.split(';')[0].trim().toLowerCase();
    if (contentType !== 'application/json') {
        throw new RequestError(415, '请使用 JSON 提交远程页面配置。');
    }

    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
        size += chunk.length;
        if (size > 8 * 1024) {
            request.resume();
            throw new RequestError(413, '远程页面配置过长。');
        }
        chunks.push(chunk);
    }

    let payload: Partial<RemoteConfig> | null;
    try {
        payload = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
        throw new RequestError(400, '远程页面配置不是有效的 JSON。');
    }

    const name = typeof payload?.name === 'string' ? payload.name.trim() : '';
    const entry = typeof payload?.entry === 'string' ? payload.entry.trim() : '';
    const exposedModule = typeof payload?.exposedModule === 'string'
        ? payload.exposedModule.trim().replace(/^\.\//, '')
        : '';
    const entryGlobalName = typeof payload?.entryGlobalName === 'string' ? payload.entryGlobalName.trim() : '';

    if (!/^[a-zA-Z0-9_-]+$/.test(name)) {
        throw new RequestError(400, 'Remote 名称只能包含英文字母、数字、下划线和连字符。');
    }
    const url = URL.canParse(entry) ? new URL(entry) : null;
    if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
        throw new RequestError(400, '请输入有效的 HTTP 或 HTTPS 远程入口 URL。');
    }
    const isNamedModule = /^[a-zA-Z0-9_$.-]+(?:\/[a-zA-Z0-9_$.-]+)*$/.test(exposedModule)
        && !exposedModule.split('/').some((part) => part === '.' || part === '..');
    if (exposedModule !== '.' && !isNamedModule) {
        throw new RequestError(400, '请输入有效的暴露模块名，例如 ./Page。');
    }
    if (payload?.entryGlobalName !== undefined && typeof payload.entryGlobalName !== 'string') {
        throw new RequestError(400, '入口全局名称必须是字符串。');
    }

    return { name, entry: url.href, exposedModule, ...(entryGlobalName && { entryGlobalName }) };
}

function sendJson(response: ServerResponse, status: number, value: unknown) {
    response.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
    });
    response.end(JSON.stringify(value));
}

export function createRemotesMiddleware(configPath: string) {
    async function readConfig(): Promise<RemoteConfig[]> {
        const config = JSON.parse(await readFile(configPath, 'utf8'));
        if (!Array.isArray(config)) {
            throw new Error('remotes.json 必须包含一个数组。');
        }
        return config;
    }

    let pendingWrite = Promise.resolve();

    return async (request: IncomingMessage, response: ServerResponse, next: () => void) => {
        const path = request.url?.split('?')[0];
        const isRead = path === '/remotes.json' && request.method === 'GET';
        const isAdd = path === '/api/remotes' && request.method === 'POST';
        if (!isRead && !isAdd) {
            next();
            return;
        }

        try {
            if (isRead) {
                sendJson(response, 200, await readConfig());
                return;
            }

            const remote = await readRemote(request);
            const write = pendingWrite.then(async () => {
                const config = await readConfig();
                if (config.some(({ name }) => name === remote.name)) {
                    throw new RequestError(409, '已经配置了同名 Remote。');
                }
                const temporaryPath = `${configPath}.${randomUUID()}.tmp`;
                try {
                    await writeFile(temporaryPath, `${JSON.stringify([...config, remote], null, 2)}\n`);
                    await rename(temporaryPath, configPath);
                } catch (error) {
                    await rm(temporaryPath, { force: true }).catch(() => {});
                    throw error;
                }
            });
            pendingWrite = write.catch(() => {});
            await write;
            sendJson(response, 201, remote);
        } catch (error) {
            if (error instanceof RequestError) {
                sendJson(response, error.status, { message: error.message });
                return;
            }
            console.error(error);
            sendJson(response, 500, { message: '无法读写 remotes.json，请检查服务端配置。' });
        }
    };
}
