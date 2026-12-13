'use strict';

/**
 * Source RCON 协议客户端（适配 ARK 专用服务器）
 *
 * ARK 的 RCON 有个坑：一条命令会回多个包，最后一个往往是
 * "Server received, but no response!!"，而且连续命令容易串包。
 * 所以这里每次执行都新建一条连接，收包靠"空闲 600ms"判定结束。
 */

const net = require('net');

const TYPE_AUTH = 3;
const TYPE_AUTH_RESPONSE = 2;
const TYPE_EXEC = 2;
const TYPE_RESPONSE = 0;

function buildPacket(id, type, body) {
  const b = Buffer.from(body == null ? '' : String(body), 'utf8');
  const size = b.length + 10; // id(4) + type(4) + body + null(2)
  const buf = Buffer.allocUnsafe(size + 4);
  buf.writeInt32LE(size, 0);
  buf.writeInt32LE(id, 4);
  buf.writeInt32LE(type, 8);
  b.copy(buf, 12);
  buf.writeInt16LE(0, 12 + b.length);
  return buf;
}

function cleanText(s) {
  return String(s).replace(/\u0000/g, '');
}

/**
 * @param {{host:string, port:number, password:string, command?:string, timeout?:number}} opts
 * @returns {Promise<string>} 服务器返回的文本
 */
function exec(opts) {
  const host = opts.host || '127.0.0.1';
  const port = Number(opts.port) || 27020;
  const password = opts.password || '';
  const command = opts.command;
  const timeout = Number(opts.timeout) || 10000;

  return new Promise((resolve, reject) => {
    let settled = false, authenticated = false;
    let buf = Buffer.alloc(0);
    let idleTimer = null;
    const bodies = [];

    const socket = net.createConnection({ host, port });
    socket.setNoDelay(true);

    const hardTimer = setTimeout(() => {
      finish(new Error(`RCON 超时（${host}:${port} 无响应）`));
    }, timeout);

    function finish(err) {
      if (settled) return;
      settled = true;
      clearTimeout(hardTimer);
      if (idleTimer) clearTimeout(idleTimer);
      socket.destroy();
      if (err) {
        reject(err);
      } else {
        const text = bodies
          .map(cleanText)
          .filter((t) => t.trim() && !/no response/i.test(t))
          .join('\n')
          .trim();
        resolve(text);
      }
    }

    function armIdle() {
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(() => finish(null), 600);
    }

    socket.on('connect', () => {
      socket.write(buildPacket(1, TYPE_AUTH, password));
    });

    socket.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      while (buf.length >= 4) {
        const size = buf.readInt32LE(0);
        if (size < 10 || size > 4194304) return finish(new Error('RCON 数据包异常'));
        if (buf.length < size + 4) break;

        const id = buf.readInt32LE(4);
        const type = buf.readInt32LE(8);
        const body = buf.subarray(12, size + 2);

        buf = buf.subarray(size + 4);

        if (type === TYPE_AUTH_RESPONSE) {
          if (id === -1) {
            finish(new Error('RCON 密码错误'));
            return;
          }
          if (authenticated || id !== 1) continue;
          authenticated = true;
          if (command !== undefined) {
            socket.write(buildPacket(2, TYPE_EXEC, command));
          }
        } else if (authenticated && type === TYPE_RESPONSE) {
          bodies.push(body.toString('utf8'));
          armIdle();
        }
      }
    });

    socket.on('error', (e) => finish(new Error(`RCON 连接失败：${e.message}`)));
    socket.on('close', () => finish(bodies.length ? null : new Error('连接提前断开')));
  });
}

/** 测试连通性 */
async function test(cfg) {
  const echo = await exec({ ...cfg, command: 'gettime' });
  return { ok: true, echo };
}

module.exports = { exec, test };

