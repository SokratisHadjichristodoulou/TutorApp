
import { Buffer } from "node:buffer";
globalThis.Buffer = Buffer;

// Next.js' compiled middleware references `AsyncLocalStorage` as a global. workerd only
// exposes it via `node:async_hooks` (not as a global, even with `nodejs_compat`), so it is
// assigned here - as `@opennextjs/aws`'s edge middleware bundler does.
import { AsyncLocalStorage } from "node:async_hooks";
globalThis.AsyncLocalStorage = AsyncLocalStorage;

// Next.js sets `__import_unsupported` on `globalThis` with `configurable: false`.
// When the middleware and the server share a Worker, the second call would throw,
// so it is skipped when the property is already set. Otherwise it runs as usual.
// See https://github.com/vercel/next.js/blob/5b7833e3/packages/next/src/server/web/globals.ts#L94-L98
const defaultDefineProperty = Object.defineProperty;
Object.defineProperty = function (o, p, a) {
	if (p === "__import_unsupported" && Boolean(globalThis.__import_unsupported)) {
		// `Object.defineProperty` returns the object it was passed.
		return o;
	}
	return defaultDefineProperty(o, p, a);
};

globalThis.openNextDebug = false;
globalThis.openNextVersion = "4.1.16";
globalThis.nextVersion = "16.4.6";

var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __commonJS = (cb, mod7) => function __require2() {
  try {
    return mod7 || (0, cb[__getOwnPropNames(cb)[0]])((mod7 = { exports: {} }).exports, mod7), mod7.exports;
  } catch (e) {
    throw mod7 = 0, e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod7, isNodeMode, target) => (target = mod7 != null ? __create(__getProtoOf(mod7)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod7 || !mod7.__esModule ? __defProp(target, "default", { value: mod7, enumerable: true }) : target,
  mod7
));

// node_modules/@opennextjs/aws/dist/utils/error.js
function isOpenNextError(e) {
  try {
    return "__openNextInternal" in e;
  } catch {
    return false;
  }
}
var IgnorableError, FatalError;
var init_error = __esm({
  "node_modules/@opennextjs/aws/dist/utils/error.js"() {
    IgnorableError = class extends Error {
      __openNextInternal = true;
      canIgnore = true;
      logLevel = 0;
      constructor(message) {
        super(message);
        this.name = "IgnorableError";
      }
    };
    FatalError = class extends Error {
      __openNextInternal = true;
      canIgnore = false;
      logLevel = 2;
      constructor(message) {
        super(message);
        this.name = "FatalError";
      }
    };
  }
});

// node_modules/@opennextjs/aws/dist/adapters/logger.js
function debug(...args) {
  if (globalThis.openNextDebug) {
    console.log(...args);
  }
}
function warn(...args) {
  console.warn(...args);
}
function error(...args) {
  if (args.some((arg) => isDownplayedErrorLog(arg))) {
    return debug(...args);
  }
  if (args.some((arg) => isOpenNextError(arg))) {
    const error2 = args.find((arg) => isOpenNextError(arg));
    if (error2.logLevel < getOpenNextErrorLogLevel()) {
      return;
    }
    if (error2.logLevel === 0) {
      return console.log(...args.map((arg) => isOpenNextError(arg) ? `${arg.name}: ${arg.message}` : arg));
    }
    if (error2.logLevel === 1) {
      return warn(...args.map((arg) => isOpenNextError(arg) ? `${arg.name}: ${arg.message}` : arg));
    }
    return console.error(...args);
  }
  console.error(...args);
}
function getOpenNextErrorLogLevel() {
  const strLevel = process.env.OPEN_NEXT_ERROR_LOG_LEVEL ?? "1";
  switch (strLevel.toLowerCase()) {
    case "debug":
    case "0":
      return 0;
    case "error":
    case "2":
      return 2;
    default:
      return 1;
  }
}
var DOWNPLAYED_ERROR_LOGS, isDownplayedErrorLog;
var init_logger = __esm({
  "node_modules/@opennextjs/aws/dist/adapters/logger.js"() {
    init_error();
    DOWNPLAYED_ERROR_LOGS = [
      {
        clientName: "S3Client",
        commandName: "GetObjectCommand",
        errorName: "NoSuchKey"
      }
    ];
    isDownplayedErrorLog = (errorLog) => DOWNPLAYED_ERROR_LOGS.some((downplayedInput) => downplayedInput.clientName === errorLog?.clientName && downplayedInput.commandName === errorLog?.commandName && (downplayedInput.errorName === errorLog?.error?.name || downplayedInput.errorName === errorLog?.error?.Code));
  }
});

// node_modules/cookie/dist/index.js
var require_dist = __commonJS({
  "node_modules/cookie/dist/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.parseCookie = parseCookie;
    exports.parse = parseCookie;
    exports.stringifyCookie = stringifyCookie;
    exports.stringifySetCookie = stringifySetCookie;
    exports.serialize = stringifySetCookie;
    exports.parseSetCookie = parseSetCookie;
    exports.stringifySetCookie = stringifySetCookie;
    exports.serialize = stringifySetCookie;
    var cookieNameRegExp = /^[\u0021-\u003A\u003C\u003E-\u007E]+$/;
    var cookieValueRegExp = /^[\u0021-\u003A\u003C-\u007E]*$/;
    var domainValueRegExp = /^([.]?[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)([.][a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/i;
    var pathValueRegExp = /^[\u0020-\u003A\u003D-\u007E]*$/;
    var maxAgeRegExp = /^-?\d+$/;
    var __toString = Object.prototype.toString;
    var NullObject = /* @__PURE__ */ (() => {
      const C = function() {
      };
      C.prototype = /* @__PURE__ */ Object.create(null);
      return C;
    })();
    function parseCookie(str, options) {
      const obj = new NullObject();
      const len = str.length;
      if (len < 2)
        return obj;
      const dec = options?.decode || decode;
      let index = 0;
      do {
        const eqIdx = eqIndex(str, index, len);
        if (eqIdx === -1)
          break;
        const endIdx = endIndex(str, index, len);
        if (eqIdx > endIdx) {
          index = str.lastIndexOf(";", eqIdx - 1) + 1;
          continue;
        }
        const key = valueSlice(str, index, eqIdx);
        if (obj[key] === void 0) {
          obj[key] = dec(valueSlice(str, eqIdx + 1, endIdx));
        }
        index = endIdx + 1;
      } while (index < len);
      return obj;
    }
    function stringifyCookie(cookie, options) {
      const enc = options?.encode || encodeURIComponent;
      const cookieStrings = [];
      for (const name of Object.keys(cookie)) {
        const val = cookie[name];
        if (val === void 0)
          continue;
        if (!cookieNameRegExp.test(name)) {
          throw new TypeError(`cookie name is invalid: ${name}`);
        }
        const value = enc(val);
        if (!cookieValueRegExp.test(value)) {
          throw new TypeError(`cookie val is invalid: ${val}`);
        }
        cookieStrings.push(`${name}=${value}`);
      }
      return cookieStrings.join("; ");
    }
    function stringifySetCookie(_name, _val, _opts) {
      const cookie = typeof _name === "object" ? _name : { ..._opts, name: _name, value: String(_val) };
      const options = typeof _val === "object" ? _val : _opts;
      const enc = options?.encode || encodeURIComponent;
      if (!cookieNameRegExp.test(cookie.name)) {
        throw new TypeError(`argument name is invalid: ${cookie.name}`);
      }
      const value = cookie.value ? enc(cookie.value) : "";
      if (!cookieValueRegExp.test(value)) {
        throw new TypeError(`argument val is invalid: ${cookie.value}`);
      }
      let str = cookie.name + "=" + value;
      if (cookie.maxAge !== void 0) {
        if (!Number.isInteger(cookie.maxAge)) {
          throw new TypeError(`option maxAge is invalid: ${cookie.maxAge}`);
        }
        str += "; Max-Age=" + cookie.maxAge;
      }
      if (cookie.domain) {
        if (!domainValueRegExp.test(cookie.domain)) {
          throw new TypeError(`option domain is invalid: ${cookie.domain}`);
        }
        str += "; Domain=" + cookie.domain;
      }
      if (cookie.path) {
        if (!pathValueRegExp.test(cookie.path)) {
          throw new TypeError(`option path is invalid: ${cookie.path}`);
        }
        str += "; Path=" + cookie.path;
      }
      if (cookie.expires) {
        if (!isDate(cookie.expires) || !Number.isFinite(cookie.expires.valueOf())) {
          throw new TypeError(`option expires is invalid: ${cookie.expires}`);
        }
        str += "; Expires=" + cookie.expires.toUTCString();
      }
      if (cookie.httpOnly) {
        str += "; HttpOnly";
      }
      if (cookie.secure) {
        str += "; Secure";
      }
      if (cookie.partitioned) {
        str += "; Partitioned";
      }
      if (cookie.priority) {
        const priority = typeof cookie.priority === "string" ? cookie.priority.toLowerCase() : void 0;
        switch (priority) {
          case "low":
            str += "; Priority=Low";
            break;
          case "medium":
            str += "; Priority=Medium";
            break;
          case "high":
            str += "; Priority=High";
            break;
          default:
            throw new TypeError(`option priority is invalid: ${cookie.priority}`);
        }
      }
      if (cookie.sameSite) {
        const sameSite = typeof cookie.sameSite === "string" ? cookie.sameSite.toLowerCase() : cookie.sameSite;
        switch (sameSite) {
          case true:
          case "strict":
            str += "; SameSite=Strict";
            break;
          case "lax":
            str += "; SameSite=Lax";
            break;
          case "none":
            str += "; SameSite=None";
            break;
          default:
            throw new TypeError(`option sameSite is invalid: ${cookie.sameSite}`);
        }
      }
      return str;
    }
    function parseSetCookie(str, options) {
      const dec = options?.decode || decode;
      const len = str.length;
      const endIdx = endIndex(str, 0, len);
      const eqIdx = eqIndex(str, 0, endIdx);
      const setCookie = eqIdx === -1 ? { name: "", value: dec(valueSlice(str, 0, endIdx)) } : {
        name: valueSlice(str, 0, eqIdx),
        value: dec(valueSlice(str, eqIdx + 1, endIdx))
      };
      let index = endIdx + 1;
      while (index < len) {
        const endIdx2 = endIndex(str, index, len);
        const eqIdx2 = eqIndex(str, index, endIdx2);
        const attr = eqIdx2 === -1 ? valueSlice(str, index, endIdx2) : valueSlice(str, index, eqIdx2);
        const val = eqIdx2 === -1 ? void 0 : valueSlice(str, eqIdx2 + 1, endIdx2);
        switch (attr.toLowerCase()) {
          case "httponly":
            setCookie.httpOnly = true;
            break;
          case "secure":
            setCookie.secure = true;
            break;
          case "partitioned":
            setCookie.partitioned = true;
            break;
          case "domain":
            setCookie.domain = val;
            break;
          case "path":
            setCookie.path = val;
            break;
          case "max-age":
            if (val && maxAgeRegExp.test(val))
              setCookie.maxAge = Number(val);
            break;
          case "expires":
            if (!val)
              break;
            const date = new Date(val);
            if (Number.isFinite(date.valueOf()))
              setCookie.expires = date;
            break;
          case "priority":
            if (!val)
              break;
            const priority = val.toLowerCase();
            if (priority === "low" || priority === "medium" || priority === "high") {
              setCookie.priority = priority;
            }
            break;
          case "samesite":
            if (!val)
              break;
            const sameSite = val.toLowerCase();
            if (sameSite === "lax" || sameSite === "strict" || sameSite === "none") {
              setCookie.sameSite = sameSite;
            }
            break;
        }
        index = endIdx2 + 1;
      }
      return setCookie;
    }
    function endIndex(str, min, len) {
      const index = str.indexOf(";", min);
      return index === -1 ? len : index;
    }
    function eqIndex(str, min, max) {
      const index = str.indexOf("=", min);
      return index < max ? index : -1;
    }
    function valueSlice(str, min, max) {
      let start = min;
      let end = max;
      do {
        const code = str.charCodeAt(start);
        if (code !== 32 && code !== 9)
          break;
      } while (++start < end);
      while (end > start) {
        const code = str.charCodeAt(end - 1);
        if (code !== 32 && code !== 9)
          break;
        end--;
      }
      return str.slice(start, end);
    }
    function decode(str) {
      if (str.indexOf("%") === -1)
        return str;
      try {
        return decodeURIComponent(str);
      } catch (e) {
        return str;
      }
    }
    function isDate(val) {
      return __toString.call(val) === "[object Date]";
    }
  }
});

// node_modules/@opennextjs/aws/dist/http/util.js
function parseSetCookieHeader(cookies) {
  if (!cookies) {
    return [];
  }
  if (typeof cookies === "string") {
    return cookies.split(/(?<!Expires=\w+),/i).map((c) => c.trim());
  }
  return cookies;
}
function getQueryFromIterator(it) {
  const query = {};
  for (const [key, value] of it) {
    if (key in query) {
      if (Array.isArray(query[key])) {
        query[key].push(value);
      } else {
        query[key] = [query[key], value];
      }
    } else {
      query[key] = value;
    }
  }
  return query;
}
var init_util = __esm({
  "node_modules/@opennextjs/aws/dist/http/util.js"() {
    init_logger();
  }
});

// node_modules/@opennextjs/aws/dist/overrides/converters/utils.js
function getQueryFromSearchParams(searchParams) {
  return getQueryFromIterator(searchParams.entries());
}
var init_utils = __esm({
  "node_modules/@opennextjs/aws/dist/overrides/converters/utils.js"() {
    init_util();
  }
});

// node_modules/@opennextjs/aws/dist/overrides/converters/edge.js
var edge_exports = {};
__export(edge_exports, {
  default: () => edge_default
});
import { Buffer as Buffer2 } from "node:buffer";
var import_cookie, NULL_BODY_STATUSES, converter, edge_default;
var init_edge = __esm({
  "node_modules/@opennextjs/aws/dist/overrides/converters/edge.js"() {
    import_cookie = __toESM(require_dist(), 1);
    init_util();
    init_utils();
    NULL_BODY_STATUSES = /* @__PURE__ */ new Set([101, 103, 204, 205, 304]);
    converter = {
      convertFrom: async (event) => {
        const url = new URL(event.url);
        const searchParams = url.searchParams;
        const query = getQueryFromSearchParams(searchParams);
        const headers = {};
        event.headers.forEach((value, key) => {
          headers[key] = value;
        });
        const rawPath = url.pathname;
        const method = event.method;
        const shouldHaveBody = method !== "GET" && method !== "HEAD";
        const body = shouldHaveBody ? Buffer2.from(await event.arrayBuffer()) : void 0;
        const cookieHeader = event.headers.get("cookie");
        const cookies = cookieHeader ? import_cookie.default.parse(cookieHeader) : {};
        return {
          type: "core",
          method,
          rawPath,
          url: event.url,
          body,
          headers,
          remoteAddress: event.headers.get("x-forwarded-for") ?? "::1",
          query,
          cookies
        };
      },
      convertTo: async (result) => {
        if ("internalEvent" in result) {
          const request = new Request(result.internalEvent.url, {
            body: result.internalEvent.body,
            method: result.internalEvent.method,
            headers: {
              ...result.internalEvent.headers,
              "x-forwarded-host": result.internalEvent.headers.host
            }
          });
          if (globalThis.__dangerous_ON_edge_converter_returns_request === true) {
            return request;
          }
          const cfCache = (result.isISR || result.internalEvent.rawPath.startsWith("/_next/image")) && process.env.DISABLE_CACHE !== "true" ? { cacheEverything: true } : {};
          return fetch(request, {
            // This is a hack to make sure that the response is cached by Cloudflare
            // See https://developers.cloudflare.com/workers/examples/cache-using-fetch/#caching-html-resources
            // @ts-expect-error - This is a Cloudflare specific option
            cf: cfCache
          });
        }
        const headers = new Headers();
        for (const [key, value] of Object.entries(result.headers)) {
          if (key === "set-cookie" && typeof value === "string") {
            const cookies = parseSetCookieHeader(value);
            for (const cookie of cookies) {
              headers.append(key, cookie);
            }
            continue;
          }
          if (Array.isArray(value)) {
            for (const v of value) {
              headers.append(key, v);
            }
          } else {
            headers.set(key, value);
          }
        }
        const body = NULL_BODY_STATUSES.has(result.statusCode) ? null : result.body;
        return new Response(body, {
          status: result.statusCode,
          headers
        });
      },
      name: "edge"
    };
    edge_default = converter;
  }
});

// node_modules/@opennextjs/aws/dist/overrides/wrappers/cloudflare-edge.js
var cloudflare_edge_exports = {};
__export(cloudflare_edge_exports, {
  default: () => cloudflare_edge_default
});
var cfPropNameMapping, handler, cloudflare_edge_default;
var init_cloudflare_edge = __esm({
  "node_modules/@opennextjs/aws/dist/overrides/wrappers/cloudflare-edge.js"() {
    cfPropNameMapping = {
      // The city name is percent-encoded.
      // See https://github.com/vercel/vercel/blob/4cb6143/packages/functions/src/headers.ts#L94C19-L94C37
      city: [encodeURIComponent, "x-open-next-city"],
      country: "x-open-next-country",
      regionCode: "x-open-next-region",
      latitude: "x-open-next-latitude",
      longitude: "x-open-next-longitude"
    };
    handler = async (handler3, converter2) => async (request, env, ctx) => {
      globalThis.process = process;
      for (const [key, value] of Object.entries(env)) {
        if (typeof value === "string") {
          process.env[key] = value;
        }
      }
      const internalEvent = await converter2.convertFrom(request);
      const cfProperties = request.cf;
      for (const [propName, mapping] of Object.entries(cfPropNameMapping)) {
        const propValue = cfProperties?.[propName];
        if (propValue != null) {
          const [encode, headerName] = Array.isArray(mapping) ? mapping : [null, mapping];
          internalEvent.headers[headerName] = encode ? encode(propValue) : propValue;
        }
      }
      const response = await handler3(internalEvent, {
        waitUntil: ctx.waitUntil.bind(ctx)
      });
      const result = await converter2.convertTo(response);
      return result;
    };
    cloudflare_edge_default = {
      wrapper: handler,
      name: "cloudflare-edge",
      supportStreaming: true,
      edgeRuntime: true
    };
  }
});

// node_modules/@opennextjs/aws/dist/overrides/tagCache/dummy.js
var dummy_exports = {};
__export(dummy_exports, {
  default: () => dummy_default
});
var dummyTagCache, dummy_default;
var init_dummy = __esm({
  "node_modules/@opennextjs/aws/dist/overrides/tagCache/dummy.js"() {
    dummyTagCache = {
      name: "dummy",
      mode: "original",
      getByPath: async () => {
        return [];
      },
      getByTag: async () => {
        return [];
      },
      getLastModified: async (_, lastModified) => {
        return lastModified ?? Date.now();
      },
      writeTags: async () => {
        return;
      },
      isStale: async (_path) => {
        return false;
      }
    };
    dummy_default = dummyTagCache;
  }
});

// node_modules/@opennextjs/aws/dist/overrides/queue/dummy.js
var dummy_exports2 = {};
__export(dummy_exports2, {
  default: () => dummy_default2
});
var dummyQueue, dummy_default2;
var init_dummy2 = __esm({
  "node_modules/@opennextjs/aws/dist/overrides/queue/dummy.js"() {
    init_error();
    dummyQueue = {
      name: "dummy",
      send: async () => {
        throw new FatalError("Dummy queue is not implemented");
      }
    };
    dummy_default2 = dummyQueue;
  }
});

// node_modules/@opennextjs/aws/dist/overrides/incrementalCache/dummy.js
var dummy_exports3 = {};
__export(dummy_exports3, {
  default: () => dummy_default3
});
var dummyIncrementalCache, dummy_default3;
var init_dummy3 = __esm({
  "node_modules/@opennextjs/aws/dist/overrides/incrementalCache/dummy.js"() {
    init_error();
    dummyIncrementalCache = {
      name: "dummy",
      get: async () => {
        throw new IgnorableError('"Dummy" cache does not cache anything');
      },
      set: async () => {
        throw new IgnorableError('"Dummy" cache does not cache anything');
      },
      delete: async () => {
        throw new IgnorableError('"Dummy" cache does not cache anything');
      }
    };
    dummy_default3 = dummyIncrementalCache;
  }
});

// node_modules/@opennextjs/aws/dist/overrides/originResolver/pattern-env.js
var pattern_env_exports = {};
__export(pattern_env_exports, {
  default: () => pattern_env_default
});
function initializeOnce() {
  if (initialized)
    return;
  cachedOrigins = JSON.parse(process.env.OPEN_NEXT_ORIGIN ?? "{}");
  const functions = globalThis.openNextConfig.functions ?? {};
  for (const key in functions) {
    if (key !== "default") {
      const value = functions[key];
      const regexes = [];
      for (const pattern of value.patterns) {
        const regexPattern = `/${pattern.replace(/\*\*/g, "(.*)").replace(/\*/g, "([^/]*)").replace(/\//g, "\\/").replace(/\?/g, ".")}`;
        regexes.push(new RegExp(regexPattern));
      }
      cachedPatterns.push({
        key,
        patterns: value.patterns,
        regexes
      });
    }
  }
  initialized = true;
}
var cachedOrigins, cachedPatterns, initialized, envLoader, pattern_env_default;
var init_pattern_env = __esm({
  "node_modules/@opennextjs/aws/dist/overrides/originResolver/pattern-env.js"() {
    init_logger();
    cachedPatterns = [];
    initialized = false;
    envLoader = {
      name: "env",
      resolve: async (_path) => {
        try {
          initializeOnce();
          for (const { key, patterns, regexes } of cachedPatterns) {
            for (const regex of regexes) {
              if (regex.test(_path)) {
                debug("Using origin", key, patterns);
                return cachedOrigins[key];
              }
            }
          }
          if (_path.startsWith("/_next/image") && cachedOrigins.imageOptimizer) {
            debug("Using origin", "imageOptimizer", _path);
            return cachedOrigins.imageOptimizer;
          }
          if (cachedOrigins.default) {
            debug("Using default origin", cachedOrigins.default, _path);
            return cachedOrigins.default;
          }
          return false;
        } catch (e) {
          error("Error while resolving origin", e);
          return false;
        }
      }
    };
    pattern_env_default = envLoader;
  }
});

// node_modules/@opennextjs/aws/dist/overrides/assetResolver/dummy.js
var dummy_exports4 = {};
__export(dummy_exports4, {
  default: () => dummy_default4
});
var resolver, dummy_default4;
var init_dummy4 = __esm({
  "node_modules/@opennextjs/aws/dist/overrides/assetResolver/dummy.js"() {
    resolver = {
      name: "dummy"
    };
    dummy_default4 = resolver;
  }
});

// node_modules/@opennextjs/aws/dist/utils/stream.js
import { ReadableStream as ReadableStream2 } from "node:stream/web";
function toReadableStream(value, isBase64) {
  return new ReadableStream2({
    pull(controller) {
      controller.enqueue(Buffer.from(value, isBase64 ? "base64" : "utf8"));
      controller.close();
    }
  }, { highWaterMark: 0 });
}
function emptyReadableStream() {
  if (process.env.OPEN_NEXT_FORCE_NON_EMPTY_RESPONSE === "true") {
    return new ReadableStream2({
      pull(controller) {
        maybeSomethingBuffer ??= Buffer.from("SOMETHING");
        controller.enqueue(maybeSomethingBuffer);
        controller.close();
      }
    }, { highWaterMark: 0 });
  }
  return new ReadableStream2({
    start(controller) {
      controller.close();
    }
  });
}
var maybeSomethingBuffer;
var init_stream = __esm({
  "node_modules/@opennextjs/aws/dist/utils/stream.js"() {
  }
});

// node_modules/@opennextjs/aws/dist/overrides/proxyExternalRequest/fetch.js
var fetch_exports = {};
__export(fetch_exports, {
  default: () => fetch_default
});
var fetchProxy, fetch_default;
var init_fetch = __esm({
  "node_modules/@opennextjs/aws/dist/overrides/proxyExternalRequest/fetch.js"() {
    init_stream();
    fetchProxy = {
      name: "fetch-proxy",
      // @ts-ignore
      proxy: async (internalEvent) => {
        const { url, headers: eventHeaders, method, body } = internalEvent;
        const headers = Object.fromEntries(Object.entries(eventHeaders).filter(([key]) => !["cf-connecting-ip", "x-forwarded-host"].includes(key.toLowerCase())));
        if (eventHeaders.host) {
          headers["x-forwarded-host"] = eventHeaders.host;
        }
        const response = await fetch(url, {
          method,
          headers,
          body
        });
        const responseHeaders = {};
        response.headers.forEach((value, key) => {
          const cur = responseHeaders[key];
          if (cur === void 0) {
            responseHeaders[key] = value;
          } else if (Array.isArray(cur)) {
            cur.push(value);
          } else {
            responseHeaders[key] = [cur, value];
          }
        });
        return {
          type: "core",
          headers: responseHeaders,
          statusCode: response.status,
          isBase64Encoded: true,
          body: response.body ?? emptyReadableStream()
        };
      }
    };
    fetch_default = fetchProxy;
  }
});

// node-builtins:node:worker_threads
import * as mod from "node:worker_threads";
var require_node_worker_threads = __commonJS({
  "node-builtins:node:worker_threads"(exports, module) {
    module.exports = mod.default ?? mod;
  }
});

// node_modules/@opennextjs/cloudflare/dist/cli/templates/shims/throw.js
var throw_exports = {};
__export(throw_exports, {
  default: () => throw_default
});
var throw_default;
var init_throw = __esm({
  "node_modules/@opennextjs/cloudflare/dist/cli/templates/shims/throw.js"() {
    throw "OpenNext shim";
    throw_default = {};
  }
});

// node-builtins:node:path
import * as mod2 from "node:path";
var require_node_path = __commonJS({
  "node-builtins:node:path"(exports, module) {
    module.exports = mod2.default ?? mod2;
  }
});

// node-builtins:node:url
import * as mod3 from "node:url";
var require_node_url = __commonJS({
  "node-builtins:node:url"(exports, module) {
    module.exports = mod3.default ?? mod3;
  }
});

// .open-next/middleware/node_modules/next/dist/build/adapter/setup-node-env.external.js
var require_setup_node_env_external = __commonJS({
  ".open-next/middleware/node_modules/next/dist/build/adapter/setup-node-env.external.js"() {
    "use strict";
    if (false) {
    }
  }
});

// .open-next/middleware/node_modules/next/dist/server/response-cache/types.js
var require_types = __commonJS({
  ".open-next/middleware/node_modules/next/dist/server/response-cache/types.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    function _export(target, all) {
      for (var name in all) Object.defineProperty(target, name, {
        enumerable: true,
        get: all[name]
      });
    }
    _export(exports, {
      CachedRouteKind: function() {
        return CachedRouteKind;
      },
      IncrementalCacheKind: function() {
        return IncrementalCacheKind;
      }
    });
    var CachedRouteKind = /* @__PURE__ */ (function(CachedRouteKind2) {
      CachedRouteKind2["APP_PAGE"] = "APP_PAGE";
      CachedRouteKind2["APP_ROUTE"] = "APP_ROUTE";
      CachedRouteKind2["PAGES"] = "PAGES";
      CachedRouteKind2["FETCH"] = "FETCH";
      CachedRouteKind2["REDIRECT"] = "REDIRECT";
      CachedRouteKind2["IMAGE"] = "IMAGE";
      return CachedRouteKind2;
    })({});
    var IncrementalCacheKind = /* @__PURE__ */ (function(IncrementalCacheKind2) {
      IncrementalCacheKind2["APP_PAGE"] = "APP_PAGE";
      IncrementalCacheKind2["APP_ROUTE"] = "APP_ROUTE";
      IncrementalCacheKind2["PAGES"] = "PAGES";
      IncrementalCacheKind2["FETCH"] = "FETCH";
      IncrementalCacheKind2["IMAGE"] = "IMAGE";
      return IncrementalCacheKind2;
    })({});
  }
});

// .open-next/middleware/node_modules/next/dist/server/lib/lru-cache.js
var require_lru_cache = __commonJS({
  ".open-next/middleware/node_modules/next/dist/server/lib/lru-cache.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    Object.defineProperty(exports, "LRUCache", {
      enumerable: true,
      get: function() {
        return LRUCache;
      }
    });
    var LRUNode = class {
      constructor(key, data, size) {
        this.prev = null;
        this.next = null;
        this.key = key;
        this.data = data;
        this.size = size;
      }
    };
    var SentinelNode = class {
      constructor() {
        this.prev = null;
        this.next = null;
      }
    };
    var LRUCache = class {
      constructor(maxSize, calculateSize, onEvict) {
        this.cache = /* @__PURE__ */ new Map();
        this.totalSize = 0;
        this.maxSize = maxSize;
        this.calculateSize = calculateSize;
        this.onEvict = onEvict;
        this.head = new SentinelNode();
        this.tail = new SentinelNode();
        this.head.next = this.tail;
        this.tail.prev = this.head;
      }
      /**
      * Adds a node immediately after the head (marks as most recently used).
      * Used when inserting new items or when an item is accessed.
      * PRECONDITION: node must be disconnected (prev/next should be null)
      */
      addToHead(node) {
        node.prev = this.head;
        node.next = this.head.next;
        this.head.next.prev = node;
        this.head.next = node;
      }
      /**
      * Removes a node from its current position in the doubly-linked list.
      * Updates the prev/next pointers of adjacent nodes to maintain list integrity.
      * PRECONDITION: node must be connected (prev/next are non-null)
      */
      removeNode(node) {
        node.prev.next = node.next;
        node.next.prev = node.prev;
      }
      /**
      * Moves an existing node to the head position (marks as most recently used).
      * This is the core LRU operation - accessed items become most recent.
      */
      moveToHead(node) {
        this.removeNode(node);
        this.addToHead(node);
      }
      /**
      * Removes and returns the least recently used node (the one before tail).
      * This is called during eviction when the cache exceeds capacity.
      * PRECONDITION: cache is not empty (ensured by caller)
      */
      removeTail() {
        const lastNode = this.tail.prev;
        this.removeNode(lastNode);
        return lastNode;
      }
      /**
      * Sets a key-value pair in the cache.
      * If the key exists, updates the value and moves to head.
      * If new, adds at head and evicts from tail if necessary.
      *
      * Time Complexity:
      * - O(1) for uniform item sizes
      * - O(k) where k is the number of items evicted (can be O(N) for variable sizes)
      */
      set(key, value) {
        const size = (this.calculateSize == null ? void 0 : this.calculateSize.call(this, value, key)) ?? 1;
        if (size <= 0) {
          throw new Error(`LRUCache: calculateSize returned ${size}, but size must be > 0. Items with size 0 would never be evicted, causing unbounded cache growth.`);
        }
        if (size > this.maxSize) {
          console.warn("Single item size exceeds maxSize");
          return false;
        }
        const existing = this.cache.get(key);
        if (existing) {
          existing.data = value;
          this.totalSize = this.totalSize - existing.size + size;
          existing.size = size;
          this.moveToHead(existing);
        } else {
          const newNode = new LRUNode(key, value, size);
          this.cache.set(key, newNode);
          this.addToHead(newNode);
          this.totalSize += size;
        }
        while (this.totalSize > this.maxSize && this.cache.size > 0) {
          const tail = this.removeTail();
          this.cache.delete(tail.key);
          this.totalSize -= tail.size;
          this.onEvict == null ? void 0 : this.onEvict.call(this, tail.key, tail.data);
        }
        return true;
      }
      /**
      * Checks if a key exists in the cache.
      * This is a pure query operation - does NOT update LRU order.
      *
      * Time Complexity: O(1)
      */
      has(key) {
        return this.cache.has(key);
      }
      /**
      * Retrieves a value by key and marks it as most recently used.
      * Moving to head maintains the LRU property for future evictions.
      *
      * Time Complexity: O(1)
      */
      get(key) {
        const node = this.cache.get(key);
        if (!node) return void 0;
        this.moveToHead(node);
        return node.data;
      }
      /**
      * Returns an iterator over the cache entries. The order is outputted in the
      * order of most recently used to least recently used.
      */
      *[Symbol.iterator]() {
        let current = this.head.next;
        while (current && current !== this.tail) {
          const node = current;
          yield [
            node.key,
            node.data
          ];
          current = current.next;
        }
      }
      /**
      * Removes a specific key from the cache.
      * Updates both the hash map and doubly-linked list.
      *
      * Note: This is an explicit removal and does NOT trigger the `onEvict`
      * callback. Use this for intentional deletions where eviction tracking
      * is not needed.
      *
      * Time Complexity: O(1)
      */
      remove(key) {
        const node = this.cache.get(key);
        if (!node) return;
        this.removeNode(node);
        this.cache.delete(key);
        this.totalSize -= node.size;
      }
      /**
      * Returns the number of items in the cache.
      */
      get size() {
        return this.cache.size;
      }
      /**
      * Returns the current total size of all cached items.
      * This uses the custom size calculation if provided.
      */
      get currentSize() {
        return this.totalSize;
      }
    };
  }
});

// .open-next/middleware/node_modules/next/dist/server/lib/incremental-cache/memory-cache.external.js
var require_memory_cache_external = __commonJS({
  ".open-next/middleware/node_modules/next/dist/server/lib/incremental-cache/memory-cache.external.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    Object.defineProperty(exports, "getMemoryCache", {
      enumerable: true,
      get: function() {
        return getMemoryCache;
      }
    });
    var _types = require_types();
    var _lrucache = require_lru_cache();
    var memoryCache;
    function getBufferSize(buffer) {
      return (buffer == null ? void 0 : buffer.length) || 0;
    }
    function getSegmentDataSize(segmentData) {
      if (!segmentData) {
        return 0;
      }
      let size = 0;
      for (const [segmentPath, buffer] of segmentData) {
        size += segmentPath.length + getBufferSize(buffer);
      }
      return size;
    }
    function getMemoryCache(maxMemoryCacheSize) {
      if (!memoryCache) {
        memoryCache = new _lrucache.LRUCache(maxMemoryCacheSize, function length({ value }, cacheKey) {
          let valueSize;
          if (!value) {
            valueSize = 25;
          } else if (value.kind === _types.CachedRouteKind.REDIRECT) {
            valueSize = JSON.stringify(value.props).length;
          } else if (value.kind === _types.CachedRouteKind.IMAGE) {
            throw new Error("invariant image should not be incremental-cache");
          } else if (value.kind === _types.CachedRouteKind.FETCH) {
            valueSize = JSON.stringify(value.data || "").length;
          } else if (value.kind === _types.CachedRouteKind.APP_ROUTE) {
            valueSize = value.body.length;
          } else if (value.kind === _types.CachedRouteKind.APP_PAGE) {
            var _value_postponed;
            valueSize = Math.max(1, value.html.length + getBufferSize(value.rscData) + (((_value_postponed = value.postponed) == null ? void 0 : _value_postponed.length) || 0) + getSegmentDataSize(value.segmentData));
          } else {
            var _JSON_stringify;
            valueSize = value.html.length + (((_JSON_stringify = JSON.stringify(value.pageData)) == null ? void 0 : _JSON_stringify.length) || 0);
          }
          return cacheKey.length + valueSize;
        });
      }
      return memoryCache;
    }
  }
});

// .open-next/middleware/node_modules/next/dist/shared/lib/page-path/ensure-leading-slash.js
var require_ensure_leading_slash = __commonJS({
  ".open-next/middleware/node_modules/next/dist/shared/lib/page-path/ensure-leading-slash.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    Object.defineProperty(exports, "ensureLeadingSlash", {
      enumerable: true,
      get: function() {
        return ensureLeadingSlash;
      }
    });
    function ensureLeadingSlash(path3) {
      return path3.startsWith("/") ? path3 : `/${path3}`;
    }
  }
});

// .open-next/middleware/node_modules/next/dist/shared/lib/router/utils/sorted-routes.js
var require_sorted_routes = __commonJS({
  ".open-next/middleware/node_modules/next/dist/shared/lib/router/utils/sorted-routes.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    function _export(target, all) {
      for (var name in all) Object.defineProperty(target, name, {
        enumerable: true,
        get: all[name]
      });
    }
    _export(exports, {
      getSortedRouteObjects: function() {
        return getSortedRouteObjects;
      },
      getSortedRoutes: function() {
        return getSortedRoutes;
      }
    });
    var UrlNode = class _UrlNode {
      insert(urlPath) {
        this._insert(urlPath.split("/").filter(Boolean), [], false);
      }
      smoosh() {
        return this._smoosh();
      }
      _smoosh(prefix = "/") {
        const childrenPaths = [
          ...this.children.keys()
        ].sort();
        if (this.slugName !== null) {
          childrenPaths.splice(childrenPaths.indexOf("[]"), 1);
        }
        if (this.restSlugName !== null) {
          childrenPaths.splice(childrenPaths.indexOf("[...]"), 1);
        }
        if (this.optionalRestSlugName !== null) {
          childrenPaths.splice(childrenPaths.indexOf("[[...]]"), 1);
        }
        const routes = childrenPaths.map((c) => this.children.get(c)._smoosh(`${prefix}${c}/`)).reduce((prev, curr) => [
          ...prev,
          ...curr
        ], []);
        if (this.slugName !== null) {
          routes.push(...this.children.get("[]")._smoosh(`${prefix}[${this.slugName}]/`));
        }
        if (!this.placeholder) {
          const r = prefix === "/" ? "/" : prefix.slice(0, -1);
          if (this.optionalRestSlugName != null) {
            throw new Error(`You cannot define a route with the same specificity as a optional catch-all route ("${r}" and "${r}[[...${this.optionalRestSlugName}]]").`);
          }
          routes.unshift(r);
        }
        if (this.restSlugName !== null) {
          routes.push(...this.children.get("[...]")._smoosh(`${prefix}[...${this.restSlugName}]/`));
        }
        if (this.optionalRestSlugName !== null) {
          routes.push(...this.children.get("[[...]]")._smoosh(`${prefix}[[...${this.optionalRestSlugName}]]/`));
        }
        return routes;
      }
      _insert(urlPaths, slugNames, isCatchAll) {
        if (urlPaths.length === 0) {
          this.placeholder = false;
          return;
        }
        if (isCatchAll) {
          throw new Error(`Catch-all must be the last part of the URL.`);
        }
        let nextSegment = urlPaths[0];
        if (nextSegment.startsWith("[") && nextSegment.endsWith("]")) {
          let handleSlug = function(previousSlug, nextSlug) {
            if (previousSlug !== null) {
              if (previousSlug !== nextSlug) {
                throw new Error(`You cannot use different slug names for the same dynamic path ('${previousSlug}' !== '${nextSlug}').`);
              }
            }
            slugNames.forEach((slug) => {
              if (slug === nextSlug) {
                throw new Error(`You cannot have the same slug name "${nextSlug}" repeat within a single dynamic path`);
              }
              if (slug.replace(/\W/g, "") === nextSegment.replace(/\W/g, "")) {
                throw new Error(`You cannot have the slug names "${slug}" and "${nextSlug}" differ only by non-word symbols within a single dynamic path`);
              }
            });
            slugNames.push(nextSlug);
          };
          let segmentName = nextSegment.slice(1, -1);
          let isOptional = false;
          if (segmentName.startsWith("[") && segmentName.endsWith("]")) {
            segmentName = segmentName.slice(1, -1);
            isOptional = true;
          }
          if (segmentName.startsWith("\u2026")) {
            throw new Error(`Detected a three-dot character ('\u2026') at ('${segmentName}'). Did you mean ('...')?`);
          }
          if (segmentName.startsWith("...")) {
            segmentName = segmentName.substring(3);
            isCatchAll = true;
          }
          if (segmentName.startsWith("[") || segmentName.endsWith("]")) {
            throw new Error(`Segment names may not start or end with extra brackets ('${segmentName}').`);
          }
          if (segmentName.startsWith(".")) {
            throw new Error(`Segment names may not start with erroneous periods ('${segmentName}').`);
          }
          if (isCatchAll) {
            if (isOptional) {
              if (this.restSlugName != null) {
                throw new Error(`You cannot use both an required and optional catch-all route at the same level ("[...${this.restSlugName}]" and "${urlPaths[0]}" ).`);
              }
              handleSlug(this.optionalRestSlugName, segmentName);
              this.optionalRestSlugName = segmentName;
              nextSegment = "[[...]]";
            } else {
              if (this.optionalRestSlugName != null) {
                throw new Error(`You cannot use both an optional and required catch-all route at the same level ("[[...${this.optionalRestSlugName}]]" and "${urlPaths[0]}").`);
              }
              handleSlug(this.restSlugName, segmentName);
              this.restSlugName = segmentName;
              nextSegment = "[...]";
            }
          } else {
            if (isOptional) {
              throw new Error(`Optional route parameters are not yet supported ("${urlPaths[0]}").`);
            }
            handleSlug(this.slugName, segmentName);
            this.slugName = segmentName;
            nextSegment = "[]";
          }
        }
        if (!this.children.has(nextSegment)) {
          this.children.set(nextSegment, new _UrlNode());
        }
        this.children.get(nextSegment)._insert(urlPaths.slice(1), slugNames, isCatchAll);
      }
      constructor() {
        this.placeholder = true;
        this.children = /* @__PURE__ */ new Map();
        this.slugName = null;
        this.restSlugName = null;
        this.optionalRestSlugName = null;
      }
    };
    function getSortedRoutes(normalizedPages) {
      const root = new UrlNode();
      normalizedPages.forEach((pagePath) => root.insert(pagePath));
      return root.smoosh();
    }
    function getSortedRouteObjects(objects, getter) {
      const indexes = {};
      const pathnames = [];
      for (let i = 0; i < objects.length; i++) {
        const pathname = getter(objects[i]);
        indexes[pathname] = i;
        pathnames[i] = pathname;
      }
      const sorted = getSortedRoutes(pathnames);
      return sorted.map((pathname) => objects[indexes[pathname]]);
    }
  }
});

// .open-next/middleware/node_modules/next/dist/shared/lib/segment.js
var require_segment = __commonJS({
  ".open-next/middleware/node_modules/next/dist/shared/lib/segment.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    function _export(target, all) {
      for (var name in all) Object.defineProperty(target, name, {
        enumerable: true,
        get: all[name]
      });
    }
    _export(exports, {
      DEFAULT_SEGMENT_KEY: function() {
        return DEFAULT_SEGMENT_KEY;
      },
      NOT_FOUND_SEGMENT_KEY: function() {
        return NOT_FOUND_SEGMENT_KEY;
      },
      PAGE_SEGMENT_KEY: function() {
        return PAGE_SEGMENT_KEY;
      },
      computeSelectedLayoutSegment: function() {
        return computeSelectedLayoutSegment;
      },
      getSegmentValue: function() {
        return getSegmentValue;
      },
      getSelectedLayoutSegmentPath: function() {
        return getSelectedLayoutSegmentPath;
      },
      isGroupSegment: function() {
        return isGroupSegment;
      },
      isParallelRouteSegment: function() {
        return isParallelRouteSegment;
      }
    });
    function getSegmentValue(segment) {
      return Array.isArray(segment) ? segment[1] : segment;
    }
    function isGroupSegment(segment) {
      return segment[0] === "(" && segment.endsWith(")");
    }
    function isParallelRouteSegment(segment) {
      return segment.startsWith("@") && segment !== "@children";
    }
    function computeSelectedLayoutSegment(segments, parallelRouteKey) {
      if (!segments || segments.length === 0) {
        return null;
      }
      const rawSegment = parallelRouteKey === "children" ? segments[0] : segments[segments.length - 1];
      return rawSegment === DEFAULT_SEGMENT_KEY ? null : rawSegment;
    }
    function getSelectedLayoutSegmentPath(tree, parallelRouteKey, first = true, segmentPath = []) {
      let node;
      if (first) {
        node = tree[1][parallelRouteKey];
      } else {
        const parallelRoutes = tree[1];
        node = parallelRoutes.children ?? Object.values(parallelRoutes)[0];
      }
      if (!node) return segmentPath;
      const segment = node[0];
      let segmentValue = getSegmentValue(segment);
      if (!segmentValue || segmentValue === PAGE_SEGMENT_KEY) {
        return segmentPath;
      }
      segmentPath.push(segmentValue);
      return getSelectedLayoutSegmentPath(node, parallelRouteKey, false, segmentPath);
    }
    var PAGE_SEGMENT_KEY = "__PAGE__";
    var DEFAULT_SEGMENT_KEY = "__DEFAULT__";
    var NOT_FOUND_SEGMENT_KEY = "/_not-found";
  }
});

// .open-next/middleware/node_modules/next/dist/shared/lib/router/utils/app-paths.js
var require_app_paths = __commonJS({
  ".open-next/middleware/node_modules/next/dist/shared/lib/router/utils/app-paths.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    function _export(target, all) {
      for (var name in all) Object.defineProperty(target, name, {
        enumerable: true,
        get: all[name]
      });
    }
    _export(exports, {
      compareAppPaths: function() {
        return compareAppPaths2;
      },
      normalizeAppPath: function() {
        return normalizeAppPath2;
      },
      normalizeRscURL: function() {
        return normalizeRscURL;
      },
      selectAppPageEntry: function() {
        return selectAppPageEntry2;
      }
    });
    var _ensureleadingslash = require_ensure_leading_slash();
    var _segment = require_segment();
    function normalizeAppPath2(route) {
      return (0, _ensureleadingslash.ensureLeadingSlash)(route.split("/").reduce((pathname, segment, index, segments) => {
        if (!segment) {
          return pathname;
        }
        if ((0, _segment.isGroupSegment)(segment)) {
          return pathname;
        }
        if (segment[0] === "@") {
          return pathname;
        }
        if ((segment === "page" || segment === "route") && index === segments.length - 1) {
          return pathname;
        }
        return `${pathname}/${segment}`;
      }, ""));
    }
    function compareAppPaths2(a, b) {
      const aHasSlot = a.includes("/@");
      const bHasSlot = b.includes("/@");
      if (aHasSlot && !bHasSlot) return -1;
      if (!aHasSlot && bHasSlot) return 1;
      return a.localeCompare(b);
    }
    function normalizeAppPageEntryPathname(appPath) {
      return normalizeAppPath2(appPath).replace(/%5F/g, "_");
    }
    function selectAppPageEntry2(pathname, appPaths, normalizePathname = normalizeAppPageEntryPathname) {
      let entry;
      for (const appPath of appPaths) {
        if (normalizePathname(appPath) !== pathname) continue;
        if (entry === void 0 || compareAppPaths2(entry, appPath) < 0) {
          entry = appPath;
        }
      }
      if (entry === void 0) {
        throw new Error(`Invariant: no direct app page entry found for ${pathname}`);
      }
      return entry;
    }
    function normalizeRscURL(url) {
      return url.replace(
        /\.rsc($|\?)/,
        // $1 ensures `?` is preserved
        "$1"
      );
    }
  }
});

// .open-next/middleware/node_modules/next/dist/shared/lib/router/utils/interception-routes.js
var require_interception_routes = __commonJS({
  ".open-next/middleware/node_modules/next/dist/shared/lib/router/utils/interception-routes.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    function _export(target, all) {
      for (var name in all) Object.defineProperty(target, name, {
        enumerable: true,
        get: all[name]
      });
    }
    _export(exports, {
      INTERCEPTION_ROUTE_MARKERS: function() {
        return INTERCEPTION_ROUTE_MARKERS;
      },
      extractInterceptionRouteInformation: function() {
        return extractInterceptionRouteInformation;
      },
      findMissingCanonicalInterceptionRoutes: function() {
        return findMissingCanonicalInterceptionRoutes;
      },
      isInterceptionRouteAppPath: function() {
        return isInterceptionRouteAppPath;
      }
    });
    var _apppaths = require_app_paths();
    var INTERCEPTION_ROUTE_MARKERS = [
      "(..)(..)",
      "(.)",
      "(..)",
      "(...)"
    ];
    function parseRoutePattern(route) {
      const segments = route.split("/").filter(Boolean);
      const tail = segments.at(-1);
      const isOptionalCatchAll = tail !== void 0 && tail.startsWith("[[...") && tail.endsWith("]]");
      const isCatchAll = tail !== void 0 && tail.startsWith("[...") && tail.endsWith("]");
      const unbounded = isOptionalCatchAll || isCatchAll;
      const prefixSegments = unbounded ? segments.slice(0, -1) : segments;
      return {
        prefix: prefixSegments.map((segment) => segment.startsWith("[") && segment.endsWith("]") ? null : segment),
        minLength: prefixSegments.length + (isCatchAll && !isOptionalCatchAll ? 1 : 0),
        unbounded
      };
    }
    function acceptsLength(pattern, length) {
      return pattern.unbounded ? length >= pattern.minLength : length === pattern.minLength;
    }
    function prefixCovers(canonical, intercepted) {
      return canonical.prefix.every((canonicalSegment, index) => {
        if (canonicalSegment === null) return true;
        const interceptedSegment = intercepted.prefix[index];
        return interceptedSegment !== void 0 && interceptedSegment !== null && canonicalSegment === interceptedSegment;
      });
    }
    function patternCoversAtLength(canonical, intercepted, length) {
      return acceptsLength(canonical, length) && acceptsLength(intercepted, length) && prefixCovers(canonical, intercepted);
    }
    function isRoutePatternCovered(route, ordinaryRoutes) {
      const intercepted = parseRoutePattern(route);
      if (!intercepted.unbounded) {
        return ordinaryRoutes.some((pattern) => patternCoversAtLength(pattern, intercepted, intercepted.minLength));
      }
      let unboundedCoverageStart = Infinity;
      for (const pattern of ordinaryRoutes) {
        if (pattern.unbounded && prefixCovers(pattern, intercepted)) {
          unboundedCoverageStart = Math.min(unboundedCoverageStart, Math.max(intercepted.minLength, pattern.minLength));
        }
      }
      if (unboundedCoverageStart === Infinity) return false;
      for (let length = intercepted.minLength; length < unboundedCoverageStart; length++) {
        if (!ordinaryRoutes.some((pattern) => patternCoversAtLength(pattern, intercepted, length))) {
          return false;
        }
      }
      return true;
    }
    function isInterceptionRouteAppPath(path3) {
      return path3.split("/").find((segment) => INTERCEPTION_ROUTE_MARKERS.find((m) => segment.startsWith(m))) !== void 0;
    }
    function extractInterceptionRouteInformation(path3) {
      let interceptingRoute;
      let marker;
      let interceptedRoute;
      for (const segment of path3.split("/")) {
        marker = INTERCEPTION_ROUTE_MARKERS.find((m) => segment.startsWith(m));
        if (marker) {
          ;
          [interceptingRoute, interceptedRoute] = path3.split(marker, 2);
          break;
        }
      }
      if (!interceptingRoute || !marker || !interceptedRoute) {
        throw new Error(`Invalid interception route: ${path3}. Must be in the format /<intercepting route>/(..|...|..)(..)/<intercepted route>`);
      }
      interceptingRoute = (0, _apppaths.normalizeAppPath)(interceptingRoute);
      switch (marker) {
        case "(.)":
          if (interceptingRoute === "/") {
            interceptedRoute = `/${interceptedRoute}`;
          } else {
            interceptedRoute = interceptingRoute + "/" + interceptedRoute;
          }
          break;
        case "(..)":
          if (interceptingRoute === "/") {
            throw new Error(`Invalid interception route: ${path3}. Cannot use (..) marker at the root level, use (.) instead.`);
          }
          interceptedRoute = interceptingRoute.split("/").slice(0, -1).concat(interceptedRoute).join("/");
          break;
        case "(...)":
          interceptedRoute = "/" + interceptedRoute;
          break;
        case "(..)(..)":
          const splitInterceptingRoute = interceptingRoute.split("/");
          if (splitInterceptingRoute.length <= 2) {
            throw new Error(`Invalid interception route: ${path3}. Cannot use (..)(..) marker at the root level or one level up.`);
          }
          interceptedRoute = splitInterceptingRoute.slice(0, -2).concat(interceptedRoute).join("/");
          break;
        default:
          throw new Error("Invariant: unexpected marker");
      }
      return {
        interceptingRoute,
        interceptedRoute
      };
    }
    function findMissingCanonicalInterceptionRoutes(appPaths) {
      const canonicalRoutes = Object.keys(appPaths).filter((route) => !isInterceptionRouteAppPath(route));
      const canonicalRoutePatterns = canonicalRoutes.map(parseRoutePattern);
      return Object.keys(appPaths).filter(isInterceptionRouteAppPath).map((interceptionRoute) => ({
        interceptionRoute,
        canonicalRoute: extractInterceptionRouteInformation(interceptionRoute).interceptedRoute
      })).filter(({ canonicalRoute }) => !isRoutePatternCovered(canonicalRoute, canonicalRoutePatterns)).sort((a, b) => a.interceptionRoute.localeCompare(b.interceptionRoute));
    }
  }
});

// .open-next/middleware/node_modules/next/dist/shared/lib/router/utils/is-dynamic.js
var require_is_dynamic = __commonJS({
  ".open-next/middleware/node_modules/next/dist/shared/lib/router/utils/is-dynamic.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    Object.defineProperty(exports, "isDynamicRoute", {
      enumerable: true,
      get: function() {
        return isDynamicRoute;
      }
    });
    var _interceptionroutes = require_interception_routes();
    var TEST_ROUTE = /\/[^/]*\[[^/]+\][^/]*(?=\/|$)/;
    var TEST_STRICT_ROUTE = /\/\[[^/]+\](?=\/|$)/;
    function isDynamicRoute(route, strict = true) {
      if ((0, _interceptionroutes.isInterceptionRouteAppPath)(route)) {
        route = (0, _interceptionroutes.extractInterceptionRouteInformation)(route).interceptedRoute;
      }
      if (strict) {
        return TEST_STRICT_ROUTE.test(route);
      }
      return TEST_ROUTE.test(route);
    }
  }
});

// .open-next/middleware/node_modules/next/dist/shared/lib/router/utils/index.js
var require_utils = __commonJS({
  ".open-next/middleware/node_modules/next/dist/shared/lib/router/utils/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    function _export(target, all) {
      for (var name in all) Object.defineProperty(target, name, {
        enumerable: true,
        get: all[name]
      });
    }
    _export(exports, {
      getSortedRouteObjects: function() {
        return _sortedroutes.getSortedRouteObjects;
      },
      getSortedRoutes: function() {
        return _sortedroutes.getSortedRoutes;
      },
      isDynamicRoute: function() {
        return _isdynamic.isDynamicRoute;
      }
    });
    var _sortedroutes = require_sorted_routes();
    var _isdynamic = require_is_dynamic();
  }
});

// .open-next/middleware/node_modules/next/dist/shared/lib/utils.js
var require_utils2 = __commonJS({
  ".open-next/middleware/node_modules/next/dist/shared/lib/utils.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    function _export(target, all) {
      for (var name in all) Object.defineProperty(target, name, {
        enumerable: true,
        get: all[name]
      });
    }
    _export(exports, {
      DecodeError: function() {
        return DecodeError;
      },
      MiddlewareNotFoundError: function() {
        return MiddlewareNotFoundError;
      },
      MissingStaticPage: function() {
        return MissingStaticPage;
      },
      NormalizeError: function() {
        return NormalizeError;
      },
      PageNotFoundError: function() {
        return PageNotFoundError;
      },
      SP: function() {
        return SP;
      },
      ST: function() {
        return ST;
      },
      WEB_VITALS: function() {
        return WEB_VITALS;
      },
      execOnce: function() {
        return execOnce;
      },
      getDisplayName: function() {
        return getDisplayName;
      },
      getLocationOrigin: function() {
        return getLocationOrigin;
      },
      getURL: function() {
        return getURL;
      },
      isAbsoluteUrl: function() {
        return isAbsoluteUrl;
      },
      isResSent: function() {
        return isResSent;
      },
      loadGetInitialProps: function() {
        return loadGetInitialProps;
      },
      normalizeRepeatedSlashes: function() {
        return normalizeRepeatedSlashes2;
      },
      stringifyError: function() {
        return stringifyError;
      }
    });
    var WEB_VITALS = [
      "CLS",
      "FCP",
      "INP",
      "LCP",
      "TTFB"
    ];
    function execOnce(fn) {
      let used = false;
      let result;
      return (...args) => {
        if (!used) {
          used = true;
          result = fn(...args);
        }
        return result;
      };
    }
    var ABSOLUTE_URL_REGEX = /^[a-zA-Z][a-zA-Z\d+\-.]*?:/;
    var isAbsoluteUrl = (url) => {
      const c = url.charCodeAt(0);
      const isLetter = c >= 65 && c <= 90 || c >= 97 && c <= 122;
      if (!isLetter) {
        return false;
      }
      return ABSOLUTE_URL_REGEX.test(url);
    };
    function getLocationOrigin() {
      const { protocol, hostname, port } = window.location;
      return `${protocol}//${hostname}${port ? ":" + port : ""}`;
    }
    function getURL() {
      const { href } = window.location;
      const origin = getLocationOrigin();
      return href.substring(origin.length);
    }
    function getDisplayName(Component) {
      return typeof Component === "string" ? Component : Component.displayName || Component.name || "Unknown";
    }
    function isResSent(res) {
      return res.finished || res.headersSent;
    }
    function normalizeRepeatedSlashes2(url) {
      const urlParts = url.split("?");
      const urlNoQuery = urlParts[0];
      return urlNoQuery.replace(/\\/g, "/").replace(/\/\/+/g, "/") + (urlParts[1] ? `?${urlParts.slice(1).join("?")}` : "");
    }
    async function loadGetInitialProps(App, ctx) {
      if (false) {
        if (App.prototype?.getInitialProps) {
          const message = `"${getDisplayName(App)}.getInitialProps()" is defined as an instance method - visit https://nextjs.org/docs/messages/get-initial-props-as-an-instance-method for more information.`;
          throw new Error(message);
        }
      }
      const res = ctx.res || ctx.ctx && ctx.ctx.res;
      if (!App.getInitialProps) {
        if (ctx.ctx && ctx.Component) {
          return {
            pageProps: await loadGetInitialProps(ctx.Component, ctx.ctx)
          };
        }
        return {};
      }
      const props = await App.getInitialProps(ctx);
      if (res && isResSent(res)) {
        return props;
      }
      if (!props) {
        const message = `"${getDisplayName(App)}.getInitialProps()" should resolve to an object. But found "${props}" instead.`;
        throw new Error(message);
      }
      if (false) {
        if (Object.keys(props).length === 0 && !ctx.ctx) {
          console.warn(`${getDisplayName(App)} returned an empty object from \`getInitialProps\`. This de-optimizes and prevents automatic static optimization. https://nextjs.org/docs/messages/empty-object-getInitialProps`);
        }
      }
      return props;
    }
    var SP = typeof performance !== "undefined";
    var ST = SP && [
      "mark",
      "measure",
      "getEntriesByName"
    ].every((method) => typeof performance[method] === "function");
    var DecodeError = class extends Error {
    };
    var NormalizeError = class extends Error {
    };
    var PageNotFoundError = class extends Error {
      constructor(page) {
        super();
        this.code = "ENOENT";
        this.name = "PageNotFoundError";
        this.message = `Cannot find module for page: ${page}`;
      }
    };
    var MissingStaticPage = class extends Error {
      constructor(page, message) {
        super();
        this.message = `Failed to load static file for page: ${page} ${message}`;
      }
    };
    var MiddlewareNotFoundError = class extends Error {
      constructor() {
        super();
        this.code = "ENOENT";
        this.message = `Cannot find the middleware module`;
      }
    };
    function stringifyError(error2) {
      return JSON.stringify({
        message: error2.message,
        stack: error2.stack
      });
    }
  }
});

// .open-next/middleware/node_modules/next/dist/shared/lib/page-path/normalize-page-path.js
var require_normalize_page_path = __commonJS({
  ".open-next/middleware/node_modules/next/dist/shared/lib/page-path/normalize-page-path.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    Object.defineProperty(exports, "normalizePagePath", {
      enumerable: true,
      get: function() {
        return normalizePagePath2;
      }
    });
    var _ensureleadingslash = require_ensure_leading_slash();
    var _utils = require_utils();
    var _utils1 = require_utils2();
    function normalizePagePath2(page) {
      const normalized = /^\/index(\/|$)/.test(page) && !(0, _utils.isDynamicRoute)(page) ? `/index${page}` : page === "/" ? "/index" : (0, _ensureleadingslash.ensureLeadingSlash)(page);
      if (false) {
        const { posix } = null;
        const resolvedPage = posix.normalize(normalized);
        if (resolvedPage !== normalized) {
          throw new _utils1.NormalizeError(`Requested and resolved page mismatch: ${normalized} ${resolvedPage}`);
        }
      }
      return normalized;
    }
  }
});

// .open-next/middleware/node_modules/next/dist/shared/lib/i18n/normalize-locale-path.js
var require_normalize_locale_path = __commonJS({
  ".open-next/middleware/node_modules/next/dist/shared/lib/i18n/normalize-locale-path.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    Object.defineProperty(exports, "normalizeLocalePath", {
      enumerable: true,
      get: function() {
        return normalizeLocalePath2;
      }
    });
    var cache = /* @__PURE__ */ new WeakMap();
    function normalizeLocalePath2(pathname, locales) {
      if (!locales) return {
        pathname
      };
      let lowercasedLocales = cache.get(locales);
      if (!lowercasedLocales) {
        lowercasedLocales = locales.map((locale) => locale.toLowerCase());
        cache.set(locales, lowercasedLocales);
      }
      let detectedLocale;
      const segments = pathname.split("/", 2);
      if (!segments[1]) return {
        pathname
      };
      const segment = segments[1].toLowerCase();
      const index = lowercasedLocales.indexOf(segment);
      if (index < 0) return {
        pathname
      };
      detectedLocale = locales[index];
      pathname = pathname.slice(detectedLocale.length + 1) || "/";
      return {
        pathname,
        detectedLocale
      };
    }
  }
});

// .open-next/middleware/node_modules/next/dist/shared/lib/invariant-error.js
var require_invariant_error = __commonJS({
  ".open-next/middleware/node_modules/next/dist/shared/lib/invariant-error.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    Object.defineProperty(exports, "InvariantError", {
      enumerable: true,
      get: function() {
        return InvariantError;
      }
    });
    var InvariantError = class extends Error {
      constructor(message, options) {
        super(`Invariant: ${message.endsWith(".") ? message : message + "."} This is a bug in Next.js.`, options);
        this.name = "InvariantError";
      }
    };
  }
});

// .open-next/middleware/node_modules/next/dist/server/normalizers/normalizers.js
var require_normalizers = __commonJS({
  ".open-next/middleware/node_modules/next/dist/server/normalizers/normalizers.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    Object.defineProperty(exports, "Normalizers", {
      enumerable: true,
      get: function() {
        return Normalizers;
      }
    });
    var Normalizers = class {
      constructor(normalizers = []) {
        this.normalizers = normalizers;
      }
      push(normalizer) {
        this.normalizers.push(normalizer);
      }
      normalize(pathname) {
        return this.normalizers.reduce((normalized, normalizer) => normalizer.normalize(normalized), pathname);
      }
    };
  }
});

// .open-next/middleware/node_modules/next/dist/server/normalizers/wrap-normalizer-fn.js
var require_wrap_normalizer_fn = __commonJS({
  ".open-next/middleware/node_modules/next/dist/server/normalizers/wrap-normalizer-fn.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    Object.defineProperty(exports, "wrapNormalizerFn", {
      enumerable: true,
      get: function() {
        return wrapNormalizerFn;
      }
    });
    function wrapNormalizerFn(fn) {
      return {
        normalize: fn
      };
    }
  }
});

// .open-next/middleware/node_modules/next/dist/server/normalizers/underscore-normalizer.js
var require_underscore_normalizer = __commonJS({
  ".open-next/middleware/node_modules/next/dist/server/normalizers/underscore-normalizer.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    Object.defineProperty(exports, "UnderscoreNormalizer", {
      enumerable: true,
      get: function() {
        return UnderscoreNormalizer;
      }
    });
    var UnderscoreNormalizer = class {
      normalize(pathname) {
        return pathname.replace(/%5F/g, "_");
      }
    };
  }
});

// .open-next/middleware/node_modules/next/dist/server/normalizers/built/app/app-pathname-normalizer.js
var require_app_pathname_normalizer = __commonJS({
  ".open-next/middleware/node_modules/next/dist/server/normalizers/built/app/app-pathname-normalizer.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    function _export(target, all) {
      for (var name in all) Object.defineProperty(target, name, {
        enumerable: true,
        get: all[name]
      });
    }
    _export(exports, {
      AppPathnameNormalizer: function() {
        return AppPathnameNormalizer;
      },
      DevAppPathnameNormalizer: function() {
        return DevAppPathnameNormalizer;
      }
    });
    var _apppaths = require_app_paths();
    var _normalizers = require_normalizers();
    var _wrapnormalizerfn = require_wrap_normalizer_fn();
    var _underscorenormalizer = require_underscore_normalizer();
    var AppPathnameNormalizer = class extends _normalizers.Normalizers {
      constructor() {
        super([
          // The pathname to match should have the trailing `/page` and other route
          // group information stripped from it.
          (0, _wrapnormalizerfn.wrapNormalizerFn)(_apppaths.normalizeAppPath),
          // The page should have the `%5F` characters replaced with `_` characters.
          new _underscorenormalizer.UnderscoreNormalizer()
        ]);
      }
      normalize(page) {
        return super.normalize(page);
      }
    };
    var DevAppPathnameNormalizer = class extends _normalizers.Normalizers {
      constructor(pageNormalizer) {
        super([
          // This should normalize the filename to a page.
          pageNormalizer,
          // Normalize the app page to a pathname.
          new AppPathnameNormalizer()
        ]);
      }
      normalize(filename) {
        return super.normalize(filename);
      }
    };
  }
});

// .open-next/middleware/node_modules/next/dist/server/route-kind.js
var require_route_kind = __commonJS({
  ".open-next/middleware/node_modules/next/dist/server/route-kind.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    Object.defineProperty(exports, "RouteKind", {
      enumerable: true,
      get: function() {
        return RouteKind;
      }
    });
    var RouteKind = /* @__PURE__ */ (function(RouteKind2) {
      RouteKind2["PAGES"] = "PAGES";
      RouteKind2["PAGES_API"] = "PAGES_API";
      RouteKind2["APP_PAGE"] = "APP_PAGE";
      RouteKind2["APP_ROUTE"] = "APP_ROUTE";
      RouteKind2["IMAGE"] = "IMAGE";
      return RouteKind2;
    })({});
  }
});

// .open-next/middleware/node_modules/next/dist/compiled/hash.js/sha256/256.js
var require__ = __commonJS({
  ".open-next/middleware/node_modules/next/dist/compiled/hash.js/sha256/256.js"(exports, module) {
    (() => {
      var t = { 226: (t2, r2, e2) => {
        "use strict";
        var n = e2(302);
        var i = e2(551);
        function BlockHash() {
          this.pending = null;
          this.pendingTotal = 0;
          this.blockSize = this.constructor.blockSize;
          this.outSize = this.constructor.outSize;
          this.hmacStrength = this.constructor.hmacStrength;
          this.padLength = this.constructor.padLength / 8;
          this.endian = "big";
          this._delta8 = this.blockSize / 8;
          this._delta32 = this.blockSize / 32;
        }
        r2.BlockHash = BlockHash;
        BlockHash.prototype.update = function update(t3, r3) {
          t3 = n.toArray(t3, r3);
          if (!this.pending) this.pending = t3;
          else this.pending = this.pending.concat(t3);
          this.pendingTotal += t3.length;
          if (this.pending.length >= this._delta8) {
            t3 = this.pending;
            var e3 = t3.length % this._delta8;
            this.pending = t3.slice(t3.length - e3, t3.length);
            if (this.pending.length === 0) this.pending = null;
            t3 = n.join32(t3, 0, t3.length - e3, this.endian);
            for (var i2 = 0; i2 < t3.length; i2 += this._delta32) this._update(t3, i2, i2 + this._delta32);
          }
          return this;
        };
        BlockHash.prototype.digest = function digest(t3) {
          this.update(this._pad());
          i(this.pending === null);
          return this._digest(t3);
        };
        BlockHash.prototype._pad = function pad() {
          var t3 = this.pendingTotal;
          var r3 = this._delta8;
          var e3 = r3 - (t3 + this.padLength) % r3;
          var n2 = new Array(e3 + this.padLength);
          n2[0] = 128;
          for (var i2 = 1; i2 < e3; i2++) n2[i2] = 0;
          t3 <<= 3;
          if (this.endian === "big") {
            for (var s = 8; s < this.padLength; s++) n2[i2++] = 0;
            n2[i2++] = 0;
            n2[i2++] = 0;
            n2[i2++] = 0;
            n2[i2++] = 0;
            n2[i2++] = t3 >>> 24 & 255;
            n2[i2++] = t3 >>> 16 & 255;
            n2[i2++] = t3 >>> 8 & 255;
            n2[i2++] = t3 & 255;
          } else {
            n2[i2++] = t3 & 255;
            n2[i2++] = t3 >>> 8 & 255;
            n2[i2++] = t3 >>> 16 & 255;
            n2[i2++] = t3 >>> 24 & 255;
            n2[i2++] = 0;
            n2[i2++] = 0;
            n2[i2++] = 0;
            n2[i2++] = 0;
            for (s = 8; s < this.padLength; s++) n2[i2++] = 0;
          }
          return n2;
        };
      }, 563: (t2, r2, e2) => {
        "use strict";
        var n = e2(302);
        var i = e2(226);
        var s = e2(101);
        var o = e2(551);
        var h = n.sum32;
        var u = n.sum32_4;
        var a = n.sum32_5;
        var l = s.ch32;
        var f = s.maj32;
        var _ = s.s0_256;
        var c = s.s1_256;
        var v = s.g0_256;
        var p = s.g1_256;
        var g = i.BlockHash;
        var d = [1116352408, 1899447441, 3049323471, 3921009573, 961987163, 1508970993, 2453635748, 2870763221, 3624381080, 310598401, 607225278, 1426881987, 1925078388, 2162078206, 2614888103, 3248222580, 3835390401, 4022224774, 264347078, 604807628, 770255983, 1249150122, 1555081692, 1996064986, 2554220882, 2821834349, 2952996808, 3210313671, 3336571891, 3584528711, 113926993, 338241895, 666307205, 773529912, 1294757372, 1396182291, 1695183700, 1986661051, 2177026350, 2456956037, 2730485921, 2820302411, 3259730800, 3345764771, 3516065817, 3600352804, 4094571909, 275423344, 430227734, 506948616, 659060556, 883997877, 958139571, 1322822218, 1537002063, 1747873779, 1955562222, 2024104815, 2227730452, 2361852424, 2428436474, 2756734187, 3204031479, 3329325298];
        function SHA256() {
          if (!(this instanceof SHA256)) return new SHA256();
          g.call(this);
          this.h = [1779033703, 3144134277, 1013904242, 2773480762, 1359893119, 2600822924, 528734635, 1541459225];
          this.k = d;
          this.W = new Array(64);
        }
        n.inherits(SHA256, g);
        t2.exports = SHA256;
        SHA256.blockSize = 512;
        SHA256.outSize = 256;
        SHA256.hmacStrength = 192;
        SHA256.padLength = 64;
        SHA256.prototype._update = function _update(t3, r3) {
          var e3 = this.W;
          for (var n2 = 0; n2 < 16; n2++) e3[n2] = t3[r3 + n2];
          for (; n2 < e3.length; n2++) e3[n2] = u(p(e3[n2 - 2]), e3[n2 - 7], v(e3[n2 - 15]), e3[n2 - 16]);
          var i2 = this.h[0];
          var s2 = this.h[1];
          var g2 = this.h[2];
          var d2 = this.h[3];
          var m = this.h[4];
          var A = this.h[5];
          var y = this.h[6];
          var S = this.h[7];
          o(this.k.length === e3.length);
          for (n2 = 0; n2 < e3.length; n2++) {
            var H = a(S, c(m), l(m, A, y), this.k[n2], e3[n2]);
            var b = h(_(i2), f(i2, s2, g2));
            S = y;
            y = A;
            A = m;
            m = h(d2, H);
            d2 = g2;
            g2 = s2;
            s2 = i2;
            i2 = h(H, b);
          }
          this.h[0] = h(this.h[0], i2);
          this.h[1] = h(this.h[1], s2);
          this.h[2] = h(this.h[2], g2);
          this.h[3] = h(this.h[3], d2);
          this.h[4] = h(this.h[4], m);
          this.h[5] = h(this.h[5], A);
          this.h[6] = h(this.h[6], y);
          this.h[7] = h(this.h[7], S);
        };
        SHA256.prototype._digest = function digest(t3) {
          if (t3 === "hex") return n.toHex32(this.h, "big");
          else return n.split32(this.h, "big");
        };
      }, 101: (t2, r2, e2) => {
        "use strict";
        var n = e2(302);
        var i = n.rotr32;
        function ft_1(t3, r3, e3, n2) {
          if (t3 === 0) return ch32(r3, e3, n2);
          if (t3 === 1 || t3 === 3) return p32(r3, e3, n2);
          if (t3 === 2) return maj32(r3, e3, n2);
        }
        r2.ft_1 = ft_1;
        function ch32(t3, r3, e3) {
          return t3 & r3 ^ ~t3 & e3;
        }
        r2.ch32 = ch32;
        function maj32(t3, r3, e3) {
          return t3 & r3 ^ t3 & e3 ^ r3 & e3;
        }
        r2.maj32 = maj32;
        function p32(t3, r3, e3) {
          return t3 ^ r3 ^ e3;
        }
        r2.p32 = p32;
        function s0_256(t3) {
          return i(t3, 2) ^ i(t3, 13) ^ i(t3, 22);
        }
        r2.s0_256 = s0_256;
        function s1_256(t3) {
          return i(t3, 6) ^ i(t3, 11) ^ i(t3, 25);
        }
        r2.s1_256 = s1_256;
        function g0_256(t3) {
          return i(t3, 7) ^ i(t3, 18) ^ t3 >>> 3;
        }
        r2.g0_256 = g0_256;
        function g1_256(t3) {
          return i(t3, 17) ^ i(t3, 19) ^ t3 >>> 10;
        }
        r2.g1_256 = g1_256;
      }, 302: (t2, r2, e2) => {
        "use strict";
        var n = e2(551);
        var i = e2(638);
        r2.inherits = i;
        function isSurrogatePair(t3, r3) {
          if ((t3.charCodeAt(r3) & 64512) !== 55296) {
            return false;
          }
          if (r3 < 0 || r3 + 1 >= t3.length) {
            return false;
          }
          return (t3.charCodeAt(r3 + 1) & 64512) === 56320;
        }
        function toArray(t3, r3) {
          if (Array.isArray(t3)) return t3.slice();
          if (!t3) return [];
          var e3 = [];
          if (typeof t3 === "string") {
            if (!r3) {
              var n2 = 0;
              for (var i2 = 0; i2 < t3.length; i2++) {
                var s = t3.charCodeAt(i2);
                if (s < 128) {
                  e3[n2++] = s;
                } else if (s < 2048) {
                  e3[n2++] = s >> 6 | 192;
                  e3[n2++] = s & 63 | 128;
                } else if (isSurrogatePair(t3, i2)) {
                  s = 65536 + ((s & 1023) << 10) + (t3.charCodeAt(++i2) & 1023);
                  e3[n2++] = s >> 18 | 240;
                  e3[n2++] = s >> 12 & 63 | 128;
                  e3[n2++] = s >> 6 & 63 | 128;
                  e3[n2++] = s & 63 | 128;
                } else {
                  e3[n2++] = s >> 12 | 224;
                  e3[n2++] = s >> 6 & 63 | 128;
                  e3[n2++] = s & 63 | 128;
                }
              }
            } else if (r3 === "hex") {
              t3 = t3.replace(/[^a-z0-9]+/gi, "");
              if (t3.length % 2 !== 0) t3 = "0" + t3;
              for (i2 = 0; i2 < t3.length; i2 += 2) e3.push(parseInt(t3[i2] + t3[i2 + 1], 16));
            }
          } else {
            for (i2 = 0; i2 < t3.length; i2++) e3[i2] = t3[i2] | 0;
          }
          return e3;
        }
        r2.toArray = toArray;
        function toHex(t3) {
          var r3 = "";
          for (var e3 = 0; e3 < t3.length; e3++) r3 += zero2(t3[e3].toString(16));
          return r3;
        }
        r2.toHex = toHex;
        function htonl(t3) {
          var r3 = t3 >>> 24 | t3 >>> 8 & 65280 | t3 << 8 & 16711680 | (t3 & 255) << 24;
          return r3 >>> 0;
        }
        r2.htonl = htonl;
        function toHex32(t3, r3) {
          var e3 = "";
          for (var n2 = 0; n2 < t3.length; n2++) {
            var i2 = t3[n2];
            if (r3 === "little") i2 = htonl(i2);
            e3 += zero8(i2.toString(16));
          }
          return e3;
        }
        r2.toHex32 = toHex32;
        function zero2(t3) {
          if (t3.length === 1) return "0" + t3;
          else return t3;
        }
        r2.zero2 = zero2;
        function zero8(t3) {
          if (t3.length === 7) return "0" + t3;
          else if (t3.length === 6) return "00" + t3;
          else if (t3.length === 5) return "000" + t3;
          else if (t3.length === 4) return "0000" + t3;
          else if (t3.length === 3) return "00000" + t3;
          else if (t3.length === 2) return "000000" + t3;
          else if (t3.length === 1) return "0000000" + t3;
          else return t3;
        }
        r2.zero8 = zero8;
        function join32(t3, r3, e3, i2) {
          var s = e3 - r3;
          n(s % 4 === 0);
          var o = new Array(s / 4);
          for (var h = 0, u = r3; h < o.length; h++, u += 4) {
            var a;
            if (i2 === "big") a = t3[u] << 24 | t3[u + 1] << 16 | t3[u + 2] << 8 | t3[u + 3];
            else a = t3[u + 3] << 24 | t3[u + 2] << 16 | t3[u + 1] << 8 | t3[u];
            o[h] = a >>> 0;
          }
          return o;
        }
        r2.join32 = join32;
        function split32(t3, r3) {
          var e3 = new Array(t3.length * 4);
          for (var n2 = 0, i2 = 0; n2 < t3.length; n2++, i2 += 4) {
            var s = t3[n2];
            if (r3 === "big") {
              e3[i2] = s >>> 24;
              e3[i2 + 1] = s >>> 16 & 255;
              e3[i2 + 2] = s >>> 8 & 255;
              e3[i2 + 3] = s & 255;
            } else {
              e3[i2 + 3] = s >>> 24;
              e3[i2 + 2] = s >>> 16 & 255;
              e3[i2 + 1] = s >>> 8 & 255;
              e3[i2] = s & 255;
            }
          }
          return e3;
        }
        r2.split32 = split32;
        function rotr32(t3, r3) {
          return t3 >>> r3 | t3 << 32 - r3;
        }
        r2.rotr32 = rotr32;
        function rotl32(t3, r3) {
          return t3 << r3 | t3 >>> 32 - r3;
        }
        r2.rotl32 = rotl32;
        function sum32(t3, r3) {
          return t3 + r3 >>> 0;
        }
        r2.sum32 = sum32;
        function sum32_3(t3, r3, e3) {
          return t3 + r3 + e3 >>> 0;
        }
        r2.sum32_3 = sum32_3;
        function sum32_4(t3, r3, e3, n2) {
          return t3 + r3 + e3 + n2 >>> 0;
        }
        r2.sum32_4 = sum32_4;
        function sum32_5(t3, r3, e3, n2, i2) {
          return t3 + r3 + e3 + n2 + i2 >>> 0;
        }
        r2.sum32_5 = sum32_5;
        function sum64(t3, r3, e3, n2) {
          var i2 = t3[r3];
          var s = t3[r3 + 1];
          var o = n2 + s >>> 0;
          var h = (o < n2 ? 1 : 0) + e3 + i2;
          t3[r3] = h >>> 0;
          t3[r3 + 1] = o;
        }
        r2.sum64 = sum64;
        function sum64_hi(t3, r3, e3, n2) {
          var i2 = r3 + n2 >>> 0;
          var s = (i2 < r3 ? 1 : 0) + t3 + e3;
          return s >>> 0;
        }
        r2.sum64_hi = sum64_hi;
        function sum64_lo(t3, r3, e3, n2) {
          var i2 = r3 + n2;
          return i2 >>> 0;
        }
        r2.sum64_lo = sum64_lo;
        function sum64_4_hi(t3, r3, e3, n2, i2, s, o, h) {
          var u = 0;
          var a = r3;
          a = a + n2 >>> 0;
          u += a < r3 ? 1 : 0;
          a = a + s >>> 0;
          u += a < s ? 1 : 0;
          a = a + h >>> 0;
          u += a < h ? 1 : 0;
          var l = t3 + e3 + i2 + o + u;
          return l >>> 0;
        }
        r2.sum64_4_hi = sum64_4_hi;
        function sum64_4_lo(t3, r3, e3, n2, i2, s, o, h) {
          var u = r3 + n2 + s + h;
          return u >>> 0;
        }
        r2.sum64_4_lo = sum64_4_lo;
        function sum64_5_hi(t3, r3, e3, n2, i2, s, o, h, u, a) {
          var l = 0;
          var f = r3;
          f = f + n2 >>> 0;
          l += f < r3 ? 1 : 0;
          f = f + s >>> 0;
          l += f < s ? 1 : 0;
          f = f + h >>> 0;
          l += f < h ? 1 : 0;
          f = f + a >>> 0;
          l += f < a ? 1 : 0;
          var _ = t3 + e3 + i2 + o + u + l;
          return _ >>> 0;
        }
        r2.sum64_5_hi = sum64_5_hi;
        function sum64_5_lo(t3, r3, e3, n2, i2, s, o, h, u, a) {
          var l = r3 + n2 + s + h + a;
          return l >>> 0;
        }
        r2.sum64_5_lo = sum64_5_lo;
        function rotr64_hi(t3, r3, e3) {
          var n2 = r3 << 32 - e3 | t3 >>> e3;
          return n2 >>> 0;
        }
        r2.rotr64_hi = rotr64_hi;
        function rotr64_lo(t3, r3, e3) {
          var n2 = t3 << 32 - e3 | r3 >>> e3;
          return n2 >>> 0;
        }
        r2.rotr64_lo = rotr64_lo;
        function shr64_hi(t3, r3, e3) {
          return t3 >>> e3;
        }
        r2.shr64_hi = shr64_hi;
        function shr64_lo(t3, r3, e3) {
          var n2 = t3 << 32 - e3 | r3 >>> e3;
          return n2 >>> 0;
        }
        r2.shr64_lo = shr64_lo;
      }, 638: (t2) => {
        if (typeof Object.create === "function") {
          t2.exports = function inherits(t3, r2) {
            if (r2) {
              t3.super_ = r2;
              t3.prototype = Object.create(r2.prototype, { constructor: { value: t3, enumerable: false, writable: true, configurable: true } });
            }
          };
        } else {
          t2.exports = function inherits(t3, r2) {
            if (r2) {
              t3.super_ = r2;
              var TempCtor = function() {
              };
              TempCtor.prototype = r2.prototype;
              t3.prototype = new TempCtor();
              t3.prototype.constructor = t3;
            }
          };
        }
      }, 551: (t2) => {
        t2.exports = assert;
        function assert(t3, r2) {
          if (!t3) throw new Error(r2 || "Assertion failed");
        }
        assert.equal = function assertEqual(t3, r2, e2) {
          if (t3 != r2) throw new Error(e2 || "Assertion failed: " + t3 + " != " + r2);
        };
      } };
      var r = {};
      function __nccwpck_require__2(e2) {
        var n = r[e2];
        if (n !== void 0) {
          return n.exports;
        }
        var i = r[e2] = { exports: {} };
        var s = true;
        try {
          t[e2](i, i.exports, __nccwpck_require__2);
          s = false;
        } finally {
          if (s) delete r[e2];
        }
        return i.exports;
      }
      if (typeof __nccwpck_require__2 !== "undefined") __nccwpck_require__2.ab = __dirname + "/";
      var e = __nccwpck_require__2(563);
      module.exports = e;
    })();
  }
});

// .open-next/middleware/node_modules/next/dist/server/lib/route-cache-key.js
var require_route_cache_key = __commonJS({
  ".open-next/middleware/node_modules/next/dist/server/lib/route-cache-key.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    function _export(target, all) {
      for (var name in all) Object.defineProperty(target, name, {
        enumerable: true,
        get: all[name]
      });
    }
    _export(exports, {
      ROUTE_CACHE_DIRECTORY: function() {
        return ROUTE_CACHE_DIRECTORY2;
      },
      getResponseCacheOwner: function() {
        return getResponseCacheOwner;
      },
      getRouteCacheKey: function() {
        return getRouteCacheKey2;
      },
      isRouteCacheOwner: function() {
        return isRouteCacheOwner;
      }
    });
    var _normalizepagepath = require_normalize_page_path();
    var _normalizelocalepath = require_normalize_locale_path();
    var _invarianterror = require_invariant_error();
    var _apppathnamenormalizer = require_app_pathname_normalizer();
    var _routekind = require_route_kind();
    var ROUTE_CACHE_DIRECTORY2 = "route-cache";
    var appPathnameNormalizer = new _apppathnamenormalizer.AppPathnameNormalizer();
    function getResponseCacheOwner(definition) {
      return {
        kind: definition.kind,
        // Pages module names can include a trailing /index in Turbopack. Their
        // pathname matches the manifest's source in both bundlers. App modules
        // retain groups and parallel slots in their cache identity.
        sourceRoute: definition.kind === _routekind.RouteKind.PAGES ? definition.pathname : definition.page
      };
    }
    function isRouteCacheOwner(pathname, owner, prerender, locales) {
      if (!prerender) {
        return false;
      }
      const kind = prerender.dataRoute === null ? _routekind.RouteKind.APP_ROUTE : prerender.dataRoute.endsWith(".json") ? _routekind.RouteKind.PAGES : prerender.dataRoute.endsWith(".rsc") ? _routekind.RouteKind.APP_PAGE : void 0;
      if (kind !== owner.kind) {
        return false;
      }
      const source = "srcRoute" in prerender ? prerender.srcRoute : prerender.fallbackSourceRoute;
      const prerenderOwner = source ?? (kind === _routekind.RouteKind.PAGES ? (0, _normalizelocalepath.normalizeLocalePath)(pathname, locales).pathname : pathname);
      return prerenderOwner === (kind === _routekind.RouteKind.PAGES ? owner.sourceRoute : appPathnameNormalizer.normalize(owner.sourceRoute));
    }
    function getRouteCacheKey2(pathname, owner) {
      if (!owner) {
        throw new _invarianterror.InvariantError("Response cache requires a source route");
      }
      const { sourceRoute } = owner;
      let source;
      if (true) {
        const sha256 = require__();
        source = sha256().update(new TextEncoder().encode(sourceRoute)).digest("hex");
      } else {
        const { createHash: createHash4 } = null;
        source = createHash4("sha256").update(sourceRoute).digest("hex");
      }
      return `/${ROUTE_CACHE_DIRECTORY2}/${owner.kind}/${source}/$${(0, _normalizepagepath.normalizePagePath)(pathname)}`;
    }
  }
});

// .open-next/middleware/node_modules/next/dist/server/lib/incremental-cache/shared-cache-controls.external.js
var require_shared_cache_controls_external = __commonJS({
  ".open-next/middleware/node_modules/next/dist/server/lib/incremental-cache/shared-cache-controls.external.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    Object.defineProperty(exports, "SharedCacheControls", {
      enumerable: true,
      get: function() {
        return SharedCacheControls;
      }
    });
    var _routecachekey = require_route_cache_key();
    var _normalizelocalepath = require_normalize_locale_path();
    var _routekind = require_route_kind();
    var SharedCacheControls = class _SharedCacheControls {
      static #_ = (
        /**
        * The in-memory cache of cache lives for routes. This cache is populated when
        * the cache is updated with new cache lives.
        */
        this.cacheControls = /* @__PURE__ */ new Map()
      );
      constructor(prerenderManifest, locales) {
        this.prerenderManifest = prerenderManifest;
        this.locales = locales;
      }
      /**
      * Try to get the cache control value for a route. This will first try to get
      * the value from the in-memory cache. If the value is not present in the
      * in-memory cache, it will be sourced from the prerender manifest.
      *
      * @param route the route to get the cache control for
      * @param owner the source route that owns the response
      * @returns the cache control for the route, or undefined if the values
      *          are not present in the in-memory cache or the prerender manifest
      */
      get(route, owner) {
        let cacheControl = _SharedCacheControls.cacheControls.get((0, _routecachekey.getRouteCacheKey)(route, owner));
        if (cacheControl) return cacheControl;
        let prerenderData = this.prerenderManifest.routes[route];
        if (prerenderData && (0, _routecachekey.isRouteCacheOwner)(route, owner, prerenderData, this.locales)) {
          const { initialRevalidateSeconds, initialExpireSeconds } = prerenderData;
          if (typeof initialRevalidateSeconds !== "undefined") {
            return {
              revalidate: initialRevalidateSeconds,
              expire: initialExpireSeconds
            };
          }
        }
        const dynamicPathname = owner.kind === _routekind.RouteKind.PAGES ? (0, _normalizelocalepath.normalizeLocalePath)(route, this.locales).pathname : route;
        const dynamicPrerenderData = this.prerenderManifest.dynamicRoutes[dynamicPathname];
        if (dynamicPrerenderData && (0, _routecachekey.isRouteCacheOwner)(route, owner, dynamicPrerenderData, this.locales)) {
          const { fallbackRevalidate, fallbackExpire } = dynamicPrerenderData;
          if (typeof fallbackRevalidate !== "undefined") {
            return {
              revalidate: fallbackRevalidate,
              expire: fallbackExpire
            };
          }
        }
        return void 0;
      }
      /**
      * Set the cache control for a route.
      *
      * @param route the route to set the cache control for
      * @param cacheControl the cache control for the route
      */
      set(route, cacheControl) {
        _SharedCacheControls.cacheControls.set(route, cacheControl);
      }
      /**
      * Clear the in-memory cache of cache controls for routes.
      */
      clear() {
        _SharedCacheControls.cacheControls.clear();
      }
    };
  }
});

// .open-next/middleware/node_modules/next/dist/server/lib/incremental-cache/tags-manifest.external.js
var require_tags_manifest_external = __commonJS({
  ".open-next/middleware/node_modules/next/dist/server/lib/incremental-cache/tags-manifest.external.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    function _export(target, all) {
      for (var name in all) Object.defineProperty(target, name, {
        enumerable: true,
        get: all[name]
      });
    }
    _export(exports, {
      areTagsExpired: function() {
        return areTagsExpired;
      },
      areTagsStale: function() {
        return areTagsStale;
      },
      tagsManifest: function() {
        return tagsManifest;
      }
    });
    var tagsManifest = /* @__PURE__ */ new Map();
    var areTagsExpired = (tags, timestamp) => {
      for (const tag of tags) {
        const entry = tagsManifest.get(tag);
        const expiredAt = entry == null ? void 0 : entry.expired;
        if (typeof expiredAt === "number") {
          const now = performance.timeOrigin + performance.now();
          const isImmediatelyExpired = expiredAt <= now && expiredAt > timestamp;
          if (isImmediatelyExpired) {
            return true;
          }
        }
      }
      return false;
    };
    var areTagsStale = (tags, timestamp) => {
      for (const tag of tags) {
        const entry = tagsManifest.get(tag);
        const staleAt = (entry == null ? void 0 : entry.stale) ?? 0;
        if (typeof staleAt === "number" && staleAt > timestamp) {
          return true;
        }
      }
      return false;
    };
  }
});

// .open-next/middleware/node_modules/next/dist/shared/lib/is-plain-object.js
var require_is_plain_object = __commonJS({
  ".open-next/middleware/node_modules/next/dist/shared/lib/is-plain-object.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    function _export(target, all) {
      for (var name in all) Object.defineProperty(target, name, {
        enumerable: true,
        get: all[name]
      });
    }
    _export(exports, {
      getObjectClassLabel: function() {
        return getObjectClassLabel;
      },
      isPlainObject: function() {
        return isPlainObject;
      }
    });
    function getObjectClassLabel(value) {
      return Object.prototype.toString.call(value);
    }
    function isPlainObject(value) {
      if (getObjectClassLabel(value) !== "[object Object]") {
        return false;
      }
      const prototype = Object.getPrototypeOf(value);
      return prototype === null || prototype.hasOwnProperty("isPrototypeOf");
    }
  }
});

// .open-next/middleware/node_modules/next/dist/lib/is-error.js
var require_is_error = __commonJS({
  ".open-next/middleware/node_modules/next/dist/lib/is-error.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    function _export(target, all) {
      for (var name in all) Object.defineProperty(target, name, {
        enumerable: true,
        get: all[name]
      });
    }
    _export(exports, {
      /**
      * Checks whether the given value is a NextError.
      * This can be used to print a more detailed error message with properties like `code` & `digest`.
      */
      default: function() {
        return isError;
      },
      getProperError: function() {
        return getProperError;
      }
    });
    var _isplainobject = require_is_plain_object();
    function safeStringifyLite(obj) {
      const seen = /* @__PURE__ */ new WeakSet();
      return JSON.stringify(obj, (_key, value) => {
        if (typeof value === "object" && value !== null) {
          if (seen.has(value)) {
            return "[Circular]";
          }
          seen.add(value);
        }
        return value;
      });
    }
    function isError(err) {
      return typeof err === "object" && err !== null && "name" in err && "message" in err;
    }
    function getProperError(err) {
      if (isError(err)) {
        return err;
      }
      if (false) {
        if (typeof err === "undefined") {
          return new Error("An undefined error was thrown, see here for more info: https://nextjs.org/docs/messages/threw-undefined");
        }
        if (err === null) {
          return new Error("A null error was thrown, see here for more info: https://nextjs.org/docs/messages/threw-undefined");
        }
      }
      return new Error((0, _isplainobject.isPlainObject)(err) ? safeStringifyLite(err) : err + "");
    }
  }
});

// .open-next/middleware/node_modules/next/dist/lib/constants.js
var require_constants = __commonJS({
  ".open-next/middleware/node_modules/next/dist/lib/constants.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    function _export(target, all) {
      for (var name in all) Object.defineProperty(target, name, {
        enumerable: true,
        get: all[name]
      });
    }
    _export(exports, {
      ACTION_SUFFIX: function() {
        return ACTION_SUFFIX;
      },
      APP_DIR_ALIAS: function() {
        return APP_DIR_ALIAS;
      },
      CACHE_ONE_YEAR_SECONDS: function() {
        return CACHE_ONE_YEAR_SECONDS;
      },
      DOT_NEXT_ALIAS: function() {
        return DOT_NEXT_ALIAS;
      },
      ESLINT_DEFAULT_DIRS: function() {
        return ESLINT_DEFAULT_DIRS;
      },
      GSP_NO_RETURNED_VALUE: function() {
        return GSP_NO_RETURNED_VALUE;
      },
      GSSP_COMPONENT_MEMBER_ERROR: function() {
        return GSSP_COMPONENT_MEMBER_ERROR;
      },
      GSSP_NO_RETURNED_VALUE: function() {
        return GSSP_NO_RETURNED_VALUE;
      },
      HTML_CONTENT_TYPE_HEADER: function() {
        return HTML_CONTENT_TYPE_HEADER;
      },
      INFINITE_CACHE: function() {
        return INFINITE_CACHE;
      },
      INSTRUMENTATION_HOOK_FILENAME: function() {
        return INSTRUMENTATION_HOOK_FILENAME;
      },
      JSON_CONTENT_TYPE_HEADER: function() {
        return JSON_CONTENT_TYPE_HEADER;
      },
      MATCHED_PATH_HEADER: function() {
        return MATCHED_PATH_HEADER;
      },
      MIDDLEWARE_FILENAME: function() {
        return MIDDLEWARE_FILENAME;
      },
      MIDDLEWARE_LOCATION_REGEXP: function() {
        return MIDDLEWARE_LOCATION_REGEXP;
      },
      NEXT_BODY_SUFFIX: function() {
        return NEXT_BODY_SUFFIX;
      },
      NEXT_CACHE_IMPLICIT_TAG_ID: function() {
        return NEXT_CACHE_IMPLICIT_TAG_ID;
      },
      NEXT_CACHE_REVALIDATED_TAGS_HEADER: function() {
        return NEXT_CACHE_REVALIDATED_TAGS_HEADER;
      },
      NEXT_CACHE_REVALIDATE_TAG_TOKEN_HEADER: function() {
        return NEXT_CACHE_REVALIDATE_TAG_TOKEN_HEADER;
      },
      NEXT_CACHE_ROOT_PARAM_TAG_ID: function() {
        return NEXT_CACHE_ROOT_PARAM_TAG_ID;
      },
      NEXT_CACHE_SOFT_TAG_MAX_LENGTH: function() {
        return NEXT_CACHE_SOFT_TAG_MAX_LENGTH;
      },
      NEXT_CACHE_TAGS_HEADER: function() {
        return NEXT_CACHE_TAGS_HEADER;
      },
      NEXT_CACHE_TAG_MAX_ITEMS: function() {
        return NEXT_CACHE_TAG_MAX_ITEMS;
      },
      NEXT_CACHE_TAG_MAX_LENGTH: function() {
        return NEXT_CACHE_TAG_MAX_LENGTH;
      },
      NEXT_DATA_SUFFIX: function() {
        return NEXT_DATA_SUFFIX;
      },
      NEXT_INTERCEPTION_MARKER_PREFIX: function() {
        return NEXT_INTERCEPTION_MARKER_PREFIX;
      },
      NEXT_META_SUFFIX: function() {
        return NEXT_META_SUFFIX;
      },
      NEXT_NAV_DEPLOYMENT_ID_HEADER: function() {
        return NEXT_NAV_DEPLOYMENT_ID_HEADER;
      },
      NEXT_QUERY_PARAM_PREFIX: function() {
        return NEXT_QUERY_PARAM_PREFIX;
      },
      NEXT_RESUME_HEADER: function() {
        return NEXT_RESUME_HEADER;
      },
      NEXT_RESUME_STATE_LENGTH_HEADER: function() {
        return NEXT_RESUME_STATE_LENGTH_HEADER;
      },
      NON_STANDARD_NODE_ENV: function() {
        return NON_STANDARD_NODE_ENV;
      },
      PAGES_DIR_ALIAS: function() {
        return PAGES_DIR_ALIAS;
      },
      PRERENDER_REVALIDATE_HEADER: function() {
        return PRERENDER_REVALIDATE_HEADER2;
      },
      PRERENDER_REVALIDATE_ONLY_GENERATED_HEADER: function() {
        return PRERENDER_REVALIDATE_ONLY_GENERATED_HEADER;
      },
      PROXY_FILENAME: function() {
        return PROXY_FILENAME;
      },
      PROXY_LOCATION_REGEXP: function() {
        return PROXY_LOCATION_REGEXP;
      },
      PUBLIC_DIR_MIDDLEWARE_CONFLICT: function() {
        return PUBLIC_DIR_MIDDLEWARE_CONFLICT;
      },
      ROOT_DIR_ALIAS: function() {
        return ROOT_DIR_ALIAS;
      },
      RSC_ACTION_CLIENT_WRAPPER_ALIAS: function() {
        return RSC_ACTION_CLIENT_WRAPPER_ALIAS;
      },
      RSC_ACTION_ENCRYPTION_ALIAS: function() {
        return RSC_ACTION_ENCRYPTION_ALIAS;
      },
      RSC_ACTION_PROXY_ALIAS: function() {
        return RSC_ACTION_PROXY_ALIAS;
      },
      RSC_ACTION_VALIDATE_ALIAS: function() {
        return RSC_ACTION_VALIDATE_ALIAS;
      },
      RSC_CACHE_WRAPPER_ALIAS: function() {
        return RSC_CACHE_WRAPPER_ALIAS;
      },
      RSC_DYNAMIC_IMPORT_WRAPPER_ALIAS: function() {
        return RSC_DYNAMIC_IMPORT_WRAPPER_ALIAS;
      },
      RSC_MOD_REF_PROXY_ALIAS: function() {
        return RSC_MOD_REF_PROXY_ALIAS;
      },
      RSC_SEGMENTS_DIR_SUFFIX: function() {
        return RSC_SEGMENTS_DIR_SUFFIX;
      },
      RSC_SEGMENT_SUFFIX: function() {
        return RSC_SEGMENT_SUFFIX;
      },
      RSC_SUFFIX: function() {
        return RSC_SUFFIX;
      },
      SERVER_PROPS_EXPORT_ERROR: function() {
        return SERVER_PROPS_EXPORT_ERROR;
      },
      SERVER_PROPS_GET_INIT_PROPS_CONFLICT: function() {
        return SERVER_PROPS_GET_INIT_PROPS_CONFLICT;
      },
      SERVER_PROPS_SSG_CONFLICT: function() {
        return SERVER_PROPS_SSG_CONFLICT;
      },
      SERVER_RUNTIME: function() {
        return SERVER_RUNTIME;
      },
      SSG_FALLBACK_EXPORT_ERROR: function() {
        return SSG_FALLBACK_EXPORT_ERROR;
      },
      SSG_GET_INITIAL_PROPS_CONFLICT: function() {
        return SSG_GET_INITIAL_PROPS_CONFLICT;
      },
      STATIC_STATUS_PAGE_GET_INITIAL_PROPS_ERROR: function() {
        return STATIC_STATUS_PAGE_GET_INITIAL_PROPS_ERROR;
      },
      TEXT_PLAIN_CONTENT_TYPE_HEADER: function() {
        return TEXT_PLAIN_CONTENT_TYPE_HEADER;
      },
      UNSTABLE_REVALIDATE_RENAME_ERROR: function() {
        return UNSTABLE_REVALIDATE_RENAME_ERROR;
      },
      WEBPACK_LAYERS: function() {
        return WEBPACK_LAYERS;
      },
      WEBPACK_RESOURCE_QUERIES: function() {
        return WEBPACK_RESOURCE_QUERIES;
      },
      WEB_SOCKET_MAX_RECONNECTIONS: function() {
        return WEB_SOCKET_MAX_RECONNECTIONS;
      }
    });
    var TEXT_PLAIN_CONTENT_TYPE_HEADER = "text/plain";
    var HTML_CONTENT_TYPE_HEADER = "text/html; charset=utf-8";
    var JSON_CONTENT_TYPE_HEADER = "application/json; charset=utf-8";
    var NEXT_QUERY_PARAM_PREFIX = "nxtP";
    var NEXT_INTERCEPTION_MARKER_PREFIX = "nxtI";
    var MATCHED_PATH_HEADER = "x-matched-path";
    var PRERENDER_REVALIDATE_HEADER2 = "x-prerender-revalidate";
    var PRERENDER_REVALIDATE_ONLY_GENERATED_HEADER = "x-prerender-revalidate-if-generated";
    var RSC_SEGMENTS_DIR_SUFFIX = ".segments";
    var RSC_SEGMENT_SUFFIX = ".segment.rsc";
    var RSC_SUFFIX = ".rsc";
    var ACTION_SUFFIX = ".action";
    var NEXT_DATA_SUFFIX = ".json";
    var NEXT_META_SUFFIX = ".meta";
    var NEXT_BODY_SUFFIX = ".body";
    var NEXT_NAV_DEPLOYMENT_ID_HEADER = "x-nextjs-deployment-id";
    var NEXT_CACHE_TAGS_HEADER = "x-next-cache-tags";
    var NEXT_CACHE_REVALIDATED_TAGS_HEADER = "x-next-revalidated-tags";
    var NEXT_CACHE_REVALIDATE_TAG_TOKEN_HEADER = "x-next-revalidate-tag-token";
    var NEXT_RESUME_HEADER = "next-resume";
    var NEXT_RESUME_STATE_LENGTH_HEADER = "x-next-resume-state-length";
    var NEXT_CACHE_TAG_MAX_ITEMS = 128;
    var NEXT_CACHE_TAG_MAX_LENGTH = 256;
    var NEXT_CACHE_SOFT_TAG_MAX_LENGTH = 1024;
    var NEXT_CACHE_IMPLICIT_TAG_ID = "_N_T_";
    var NEXT_CACHE_ROOT_PARAM_TAG_ID = "_N_RP_";
    var CACHE_ONE_YEAR_SECONDS = 31536e3;
    var INFINITE_CACHE = 4294967294;
    var MIDDLEWARE_FILENAME = "middleware";
    var MIDDLEWARE_LOCATION_REGEXP = `(?:src/)?${MIDDLEWARE_FILENAME}`;
    var PROXY_FILENAME = "proxy";
    var PROXY_LOCATION_REGEXP = `(?:src/)?${PROXY_FILENAME}`;
    var INSTRUMENTATION_HOOK_FILENAME = "instrumentation";
    var PAGES_DIR_ALIAS = "private-next-pages";
    var DOT_NEXT_ALIAS = "private-dot-next";
    var ROOT_DIR_ALIAS = "private-next-root-dir";
    var APP_DIR_ALIAS = "private-next-app-dir";
    var RSC_MOD_REF_PROXY_ALIAS = "private-next-rsc-mod-ref-proxy";
    var RSC_ACTION_VALIDATE_ALIAS = "private-next-rsc-action-validate";
    var RSC_ACTION_PROXY_ALIAS = "private-next-rsc-server-reference";
    var RSC_CACHE_WRAPPER_ALIAS = "private-next-rsc-cache-wrapper";
    var RSC_DYNAMIC_IMPORT_WRAPPER_ALIAS = "private-next-rsc-track-dynamic-import";
    var RSC_ACTION_ENCRYPTION_ALIAS = "private-next-rsc-action-encryption";
    var RSC_ACTION_CLIENT_WRAPPER_ALIAS = "private-next-rsc-action-client-wrapper";
    var PUBLIC_DIR_MIDDLEWARE_CONFLICT = `You can not have a '_next' folder inside of your public folder. This conflicts with the internal '/_next' route. https://nextjs.org/docs/messages/public-next-folder-conflict`;
    var SSG_GET_INITIAL_PROPS_CONFLICT = `You can not use getInitialProps with getStaticProps. To use SSG, please remove your getInitialProps`;
    var SERVER_PROPS_GET_INIT_PROPS_CONFLICT = `You can not use getInitialProps with getServerSideProps. Please remove getInitialProps.`;
    var SERVER_PROPS_SSG_CONFLICT = `You can not use getStaticProps or getStaticPaths with getServerSideProps. To use SSG, please remove getServerSideProps`;
    var STATIC_STATUS_PAGE_GET_INITIAL_PROPS_ERROR = `can not have getInitialProps/getServerSideProps, https://nextjs.org/docs/messages/404-get-initial-props`;
    var SERVER_PROPS_EXPORT_ERROR = `pages with \`getServerSideProps\` can not be exported. See more info here: https://nextjs.org/docs/messages/gssp-export`;
    var GSP_NO_RETURNED_VALUE = "Your `getStaticProps` function did not return an object. Did you forget to add a `return`?";
    var GSSP_NO_RETURNED_VALUE = "Your `getServerSideProps` function did not return an object. Did you forget to add a `return`?";
    var UNSTABLE_REVALIDATE_RENAME_ERROR = "The `unstable_revalidate` property is available for general use.\nPlease use `revalidate` instead.";
    var GSSP_COMPONENT_MEMBER_ERROR = `can not be attached to a page's component and must be exported from the page. See more info here: https://nextjs.org/docs/messages/gssp-component-member`;
    var NON_STANDARD_NODE_ENV = `You are using a non-standard "NODE_ENV" value in your environment. This creates inconsistencies in the project and is strongly advised against. Read more: https://nextjs.org/docs/messages/non-standard-node-env`;
    var SSG_FALLBACK_EXPORT_ERROR = `Pages with \`fallback\` enabled in \`getStaticPaths\` can not be exported. See more info here: https://nextjs.org/docs/messages/ssg-fallback-true-export`;
    var ESLINT_DEFAULT_DIRS = [
      "app",
      "pages",
      "components",
      "lib",
      "src"
    ];
    var SERVER_RUNTIME = {
      edge: "edge",
      experimentalEdge: "experimental-edge",
      nodejs: "nodejs"
    };
    var WEB_SOCKET_MAX_RECONNECTIONS = 12;
    var WEBPACK_LAYERS_NAMES = {
      /**
      * The layer for the shared code between the client and server bundles.
      */
      shared: "shared",
      /**
      * The layer for server-only runtime and picking up `react-server` export conditions.
      * Including app router RSC pages and app router custom routes and metadata routes.
      */
      reactServerComponents: "rsc",
      /**
      * Server Side Rendering layer for app (ssr).
      */
      serverSideRendering: "ssr",
      /**
      * The browser client bundle layer for actions.
      */
      actionBrowser: "action-browser",
      /**
      * The Node.js bundle layer for the API routes.
      */
      apiNode: "api-node",
      /**
      * The Edge Lite bundle layer for the API routes.
      */
      apiEdge: "api-edge",
      /**
      * The layer for the middleware code.
      */
      middleware: "middleware",
      /**
      * The layer for the instrumentation hooks.
      */
      instrument: "instrument",
      /**
      * The layer for assets on the edge.
      */
      edgeAsset: "edge-asset",
      /**
      * The browser client bundle layer for App directory.
      */
      appPagesBrowser: "app-pages-browser",
      /**
      * The browser client bundle layer for Pages directory.
      */
      pagesDirBrowser: "pages-dir-browser",
      /**
      * The Edge Lite bundle layer for Pages directory.
      */
      pagesDirEdge: "pages-dir-edge",
      /**
      * The Node.js bundle layer for Pages directory.
      */
      pagesDirNode: "pages-dir-node"
    };
    var WEBPACK_LAYERS = {
      ...WEBPACK_LAYERS_NAMES,
      GROUP: {
        builtinReact: [
          WEBPACK_LAYERS_NAMES.reactServerComponents,
          WEBPACK_LAYERS_NAMES.actionBrowser
        ],
        serverOnly: [
          WEBPACK_LAYERS_NAMES.reactServerComponents,
          WEBPACK_LAYERS_NAMES.actionBrowser,
          WEBPACK_LAYERS_NAMES.instrument,
          WEBPACK_LAYERS_NAMES.middleware
        ],
        neutralTarget: [
          // pages api
          WEBPACK_LAYERS_NAMES.apiNode,
          WEBPACK_LAYERS_NAMES.apiEdge
        ],
        clientOnly: [
          WEBPACK_LAYERS_NAMES.serverSideRendering,
          WEBPACK_LAYERS_NAMES.appPagesBrowser
        ],
        bundled: [
          WEBPACK_LAYERS_NAMES.reactServerComponents,
          WEBPACK_LAYERS_NAMES.actionBrowser,
          WEBPACK_LAYERS_NAMES.serverSideRendering,
          WEBPACK_LAYERS_NAMES.appPagesBrowser,
          WEBPACK_LAYERS_NAMES.shared,
          WEBPACK_LAYERS_NAMES.instrument,
          WEBPACK_LAYERS_NAMES.middleware
        ],
        appPages: [
          // app router pages and layouts
          WEBPACK_LAYERS_NAMES.reactServerComponents,
          WEBPACK_LAYERS_NAMES.serverSideRendering,
          WEBPACK_LAYERS_NAMES.appPagesBrowser,
          WEBPACK_LAYERS_NAMES.actionBrowser
        ]
      }
    };
    var WEBPACK_RESOURCE_QUERIES = {
      edgeSSREntry: "__next_edge_ssr_entry__",
      metadata: "__next_metadata__",
      metadataRoute: "__next_metadata_route__",
      metadataImageMeta: "__next_metadata_image_meta__"
    };
  }
});

// .open-next/middleware/node_modules/next/dist/lib/interop-default.js
var require_interop_default = __commonJS({
  ".open-next/middleware/node_modules/next/dist/lib/interop-default.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    Object.defineProperty(exports, "interopDefault", {
      enumerable: true,
      get: function() {
        return interopDefault;
      }
    });
    function interopDefault(mod7) {
      return mod7.default || mod7;
    }
  }
});

// .open-next/middleware/node_modules/next/dist/server/app-render/async-local-storage.js
var require_async_local_storage = __commonJS({
  ".open-next/middleware/node_modules/next/dist/server/app-render/async-local-storage.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    function _export(target, all) {
      for (var name in all) Object.defineProperty(target, name, {
        enumerable: true,
        get: all[name]
      });
    }
    _export(exports, {
      bindSnapshot: function() {
        return bindSnapshot;
      },
      createAsyncLocalStorage: function() {
        return createAsyncLocalStorage;
      },
      createSnapshot: function() {
        return createSnapshot;
      },
      getOrCreateGlobalAsyncLocalStorage: function() {
        return getOrCreateGlobalAsyncLocalStorage;
      }
    });
    var sharedAsyncLocalStorageNotAvailableError = new Error("Invariant: AsyncLocalStorage accessed in runtime where it is not available");
    var FakeAsyncLocalStorage = class {
      disable() {
        throw sharedAsyncLocalStorageNotAvailableError;
      }
      getStore() {
        return void 0;
      }
      run() {
        throw sharedAsyncLocalStorageNotAvailableError;
      }
      exit() {
        throw sharedAsyncLocalStorageNotAvailableError;
      }
      enterWith() {
        throw sharedAsyncLocalStorageNotAvailableError;
      }
      static bind(fn) {
        return fn;
      }
    };
    var maybeGlobalAsyncLocalStorage = typeof globalThis !== "undefined" && globalThis.AsyncLocalStorage;
    function createAsyncLocalStorage() {
      if (maybeGlobalAsyncLocalStorage) {
        return new maybeGlobalAsyncLocalStorage();
      }
      return new FakeAsyncLocalStorage();
    }
    function getOrCreateGlobalAsyncLocalStorage(name) {
      const key = /* @__PURE__ */ Symbol.for(`@next/${name}@${"16.4.6"}`);
      const globalStore = globalThis;
      return globalStore[key] ??= createAsyncLocalStorage();
    }
    function bindSnapshot(fn) {
      if (maybeGlobalAsyncLocalStorage) {
        return maybeGlobalAsyncLocalStorage.bind(fn);
      }
      return FakeAsyncLocalStorage.bind(fn);
    }
    function createSnapshot() {
      if (maybeGlobalAsyncLocalStorage) {
        return maybeGlobalAsyncLocalStorage.snapshot();
      }
      return function(fn, ...args) {
        return fn(...args);
      };
    }
  }
});

// .open-next/middleware/node_modules/next/dist/server/app-render/work-unit-async-storage-instance.js
var require_work_unit_async_storage_instance = __commonJS({
  ".open-next/middleware/node_modules/next/dist/server/app-render/work-unit-async-storage-instance.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    Object.defineProperty(exports, "workUnitAsyncStorageInstance", {
      enumerable: true,
      get: function() {
        return workUnitAsyncStorageInstance;
      }
    });
    var _asynclocalstorage = require_async_local_storage();
    var workUnitAsyncStorageInstance = (0, _asynclocalstorage.getOrCreateGlobalAsyncLocalStorage)("work-unit-async-storage");
  }
});

// .open-next/middleware/node_modules/next/dist/server/app-render/work-unit-async-storage.external.js
var require_work_unit_async_storage_external = __commonJS({
  ".open-next/middleware/node_modules/next/dist/server/app-render/work-unit-async-storage.external.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    function _export(target, all) {
      for (var name in all) Object.defineProperty(target, name, {
        enumerable: true,
        get: all[name]
      });
    }
    _export(exports, {
      getCacheSignal: function() {
        return getCacheSignal;
      },
      getDraftModeProviderForCacheScope: function() {
        return getDraftModeProviderForCacheScope;
      },
      getHmrRefreshHash: function() {
        return getHmrRefreshHash;
      },
      getResumeDataCache: function() {
        return getResumeDataCache;
      },
      getServerComponentsHmrCache: function() {
        return getServerComponentsHmrCache;
      },
      getStagedRenderingController: function() {
        return getStagedRenderingController;
      },
      getVaryParamsAccumulator: function() {
        return getVaryParamsAccumulator;
      },
      isHmrRefresh: function() {
        return isHmrRefresh;
      },
      throwForMissingRequestStore: function() {
        return throwForMissingRequestStore;
      },
      throwInvariantForMissingStore: function() {
        return throwInvariantForMissingStore;
      },
      willConsumerServerCache: function() {
        return willConsumerServerCache;
      },
      workUnitAsyncStorage: function() {
        return _workunitasyncstorageinstance.workUnitAsyncStorageInstance;
      }
    });
    var _workunitasyncstorageinstance = require_work_unit_async_storage_instance();
    var _invarianterror = require_invariant_error();
    function willConsumerServerCache(workUnitStore) {
      if (!workUnitStore) {
        return false;
      }
      switch (workUnitStore.type) {
        case "cache":
        case "private-cache":
        case "unstable-cache":
          return workUnitStore.consumerWillServerCache;
        case "prerender":
        case "prerender-client":
        case "prerender-legacy":
          return true;
        case "request":
        case "prerender-runtime":
        case "validation-client":
        case "build-time-generator":
          return false;
        default:
          return workUnitStore;
      }
    }
    function throwForMissingRequestStore(callingExpression) {
      throw new Error(`\`${callingExpression}\` was called outside a request scope. Read more: https://nextjs.org/docs/messages/next-dynamic-api-wrong-context`);
    }
    function throwInvariantForMissingStore() {
      throw new _invarianterror.InvariantError("Expected workUnitAsyncStorage to have a store.");
    }
    function getResumeDataCache(workUnitStore) {
      switch (workUnitStore.type) {
        case "request":
        case "prerender":
        case "prerender-runtime":
        case "prerender-client":
        case "validation-client":
          return workUnitStore.resumeDataCache;
        case "cache":
        case "private-cache":
        case "unstable-cache":
        case "prerender-legacy":
        case "build-time-generator":
          return null;
        default:
          return workUnitStore;
      }
    }
    function getHmrRefreshHash(workUnitStore) {
      if (process.env.__NEXT_DEV_SERVER) {
        switch (workUnitStore.type) {
          case "cache":
          case "private-cache":
          case "prerender":
          case "prerender-runtime":
          case "request":
            return workUnitStore.hmrRefreshHash;
          case "prerender-client":
          case "validation-client":
          case "prerender-legacy":
          case "unstable-cache":
          case "build-time-generator":
            break;
          default:
            workUnitStore;
        }
      }
      return void 0;
    }
    function isHmrRefresh(workUnitStore) {
      if (process.env.__NEXT_DEV_SERVER) {
        switch (workUnitStore.type) {
          case "cache":
          case "private-cache":
          case "request":
            return workUnitStore.isHmrRefresh ?? false;
          case "prerender":
          case "prerender-client":
          case "validation-client":
          case "prerender-runtime":
          case "prerender-legacy":
          case "unstable-cache":
          case "build-time-generator":
            break;
          default:
            workUnitStore;
        }
      }
      return false;
    }
    function getServerComponentsHmrCache(workUnitStore) {
      if (process.env.__NEXT_DEV_SERVER) {
        switch (workUnitStore.type) {
          case "cache":
          case "private-cache":
          case "request":
            return workUnitStore.serverComponentsHmrCache;
          case "prerender":
          case "prerender-client":
          case "validation-client":
          case "prerender-runtime":
          case "prerender-legacy":
          case "unstable-cache":
          case "build-time-generator":
            break;
          default:
            workUnitStore;
        }
      }
      return void 0;
    }
    function getDraftModeProviderForCacheScope(workStore, workUnitStore) {
      if (workStore.isDraftMode) {
        switch (workUnitStore.type) {
          case "cache":
          case "private-cache":
          case "unstable-cache":
          case "prerender-runtime":
          case "request":
            return workUnitStore.draftMode;
          case "prerender":
          case "prerender-client":
          case "validation-client":
          case "prerender-legacy":
          case "build-time-generator":
            break;
          default:
            workUnitStore;
        }
      }
      return void 0;
    }
    function getStagedRenderingController(workUnitStore) {
      switch (workUnitStore.type) {
        case "request":
        case "prerender-runtime":
        case "prerender":
          return workUnitStore.stagedRendering ?? null;
        case "prerender-client":
        case "validation-client":
        case "prerender-legacy":
        case "cache":
        case "private-cache":
        case "unstable-cache":
        case "build-time-generator":
          return null;
        default:
          return workUnitStore;
      }
    }
    function getCacheSignal(workUnitStore) {
      switch (workUnitStore.type) {
        case "prerender":
        case "prerender-client":
        case "validation-client":
        case "prerender-runtime":
          return workUnitStore.cacheSignal;
        case "request": {
          if (workUnitStore.cacheSignal) {
            return workUnitStore.cacheSignal;
          }
        }
        case "prerender-legacy":
        case "cache":
        case "private-cache":
        case "unstable-cache":
        case "build-time-generator":
          return null;
        default:
          return workUnitStore;
      }
    }
    function getVaryParamsAccumulator(workUnitStore) {
      switch (workUnitStore.type) {
        case "prerender":
        case "prerender-runtime":
        case "request": {
          return workUnitStore.varyParamsAccumulator ?? null;
        }
        case "prerender-legacy":
        case "cache":
        case "private-cache":
        case "prerender-client":
        case "validation-client":
        case "unstable-cache":
        case "build-time-generator":
          return null;
        default:
          workUnitStore;
          return null;
      }
    }
  }
});

// .open-next/middleware/node_modules/next/dist/shared/lib/server-reference-info.js
var require_server_reference_info = __commonJS({
  ".open-next/middleware/node_modules/next/dist/shared/lib/server-reference-info.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    function _export(target, all) {
      for (var name in all) Object.defineProperty(target, name, {
        enumerable: true,
        get: all[name]
      });
    }
    _export(exports, {
      SERVER_REFERENCE_ID_LENGTH: function() {
        return SERVER_REFERENCE_ID_LENGTH;
      },
      extractInfoFromServerReferenceId: function() {
        return extractInfoFromServerReferenceId;
      },
      mightBeServerReferenceId: function() {
        return mightBeServerReferenceId;
      },
      omitUnusedArgs: function() {
        return omitUnusedArgs;
      }
    });
    var SERVER_REFERENCE_ID_LENGTH = 42;
    function mightBeServerReferenceId(id) {
      return id.length === SERVER_REFERENCE_ID_LENGTH;
    }
    function extractInfoFromServerReferenceId(id) {
      const infoByte = parseInt(id.slice(0, 2), 16);
      const typeBit = infoByte >> 7 & 1;
      const argMask = infoByte >> 1 & 63;
      const restArgs = infoByte & 1;
      const usedArgs = Array(6);
      for (let index = 0; index < 6; index++) {
        const bitPosition = 5 - index;
        const bit = argMask >> bitPosition & 1;
        usedArgs[index] = bit === 1;
      }
      return {
        type: typeBit === 1 ? "use-cache" : "server-action",
        usedArgs,
        hasRestArgs: restArgs === 1
      };
    }
    function omitUnusedArgs(args, info) {
      const filteredArgs = new Array(args.length);
      let length = 0;
      for (let index = 0; index < args.length; index++) {
        if (index < 6 && info.usedArgs[index] || // This assumes that the server reference info byte has the restArgs bit
        // set to 1 if there are more than 6 args.
        index >= 6 && info.hasRestArgs) {
          filteredArgs[index] = args[index];
          length = index + 1;
        }
      }
      filteredArgs.length = length;
      return filteredArgs;
    }
  }
});

// .open-next/middleware/node_modules/next/dist/lib/client-and-server-references.js
var require_client_and_server_references = __commonJS({
  ".open-next/middleware/node_modules/next/dist/lib/client-and-server-references.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    function _export(target, all) {
      for (var name in all) Object.defineProperty(target, name, {
        enumerable: true,
        get: all[name]
      });
    }
    _export(exports, {
      getUseCacheFunctionInfo: function() {
        return getUseCacheFunctionInfo;
      },
      isClientReference: function() {
        return isClientReference;
      },
      isServerReference: function() {
        return isServerReference;
      },
      isUseCacheFunction: function() {
        return isUseCacheFunction;
      }
    });
    var _serverreferenceinfo = require_server_reference_info();
    function isServerReference(value) {
      return value.$$typeof === /* @__PURE__ */ Symbol.for("react.server.reference");
    }
    function isUseCacheFunction(value) {
      if (!isServerReference(value)) {
        return false;
      }
      const { type } = (0, _serverreferenceinfo.extractInfoFromServerReferenceId)(value.$$id);
      return type === "use-cache";
    }
    function getUseCacheFunctionInfo(value) {
      if (!isServerReference(value)) {
        return null;
      }
      const info = (0, _serverreferenceinfo.extractInfoFromServerReferenceId)(value.$$id);
      return info.type === "use-cache" ? info : null;
    }
    function isClientReference(mod7) {
      const defaultExport = (mod7 == null ? void 0 : mod7.default) || mod7;
      return (defaultExport == null ? void 0 : defaultExport.$$typeof) === /* @__PURE__ */ Symbol.for("react.client.reference");
    }
  }
});

// .open-next/middleware/node_modules/next/dist/compiled/@opentelemetry/api/index.js
var require_api = __commonJS({
  ".open-next/middleware/node_modules/next/dist/compiled/@opentelemetry/api/index.js"(exports, module) {
    (() => {
      "use strict";
      var e = { 912: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.ContextAPI = void 0;
        const n = r2(108);
        const a = r2(221);
        const o = r2(44);
        const i = "context";
        const c = new n.NoopContextManager();
        class ContextAPI {
          constructor() {
          }
          static getInstance() {
            if (!this._instance) {
              this._instance = new ContextAPI();
            }
            return this._instance;
          }
          setGlobalContextManager(e3) {
            return (0, a.registerGlobal)(i, e3, o.DiagAPI.instance());
          }
          active() {
            return this._getContextManager().active();
          }
          with(e3, t3, r3, ...n2) {
            return this._getContextManager().with(e3, t3, r3, ...n2);
          }
          bind(e3, t3) {
            return this._getContextManager().bind(e3, t3);
          }
          _getContextManager() {
            return (0, a.getGlobal)(i) || c;
          }
          disable() {
            this._getContextManager().disable();
            (0, a.unregisterGlobal)(i, o.DiagAPI.instance());
          }
        }
        t2.ContextAPI = ContextAPI;
      }, 44: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.DiagAPI = void 0;
        const n = r2(757);
        const a = r2(412);
        const o = r2(711);
        const i = r2(221);
        const c = "diag";
        class DiagAPI {
          constructor() {
            function _logProxy(e4) {
              return function(...t3) {
                const r3 = (0, i.getGlobal)("diag");
                if (!r3) return;
                return r3[e4](...t3);
              };
            }
            const e3 = this;
            const setLogger = (t3, r3 = { logLevel: o.DiagLogLevel.INFO }) => {
              var n2, c2, s;
              if (t3 === e3) {
                const t4 = new Error("Cannot use diag as the logger for itself. Please use a DiagLogger implementation like ConsoleDiagLogger or a custom implementation");
                e3.error((n2 = t4.stack) !== null && n2 !== void 0 ? n2 : t4.message);
                return false;
              }
              if (typeof r3 === "number") {
                r3 = { logLevel: r3 };
              }
              const u = (0, i.getGlobal)("diag");
              const l = (0, a.createLogLevelDiagLogger)((c2 = r3.logLevel) !== null && c2 !== void 0 ? c2 : o.DiagLogLevel.INFO, t3);
              if (u && !r3.suppressOverrideMessage) {
                const e4 = (s = new Error().stack) !== null && s !== void 0 ? s : "<failed to generate stacktrace>";
                u.warn(`Current logger will be overwritten from ${e4}`);
                l.warn(`Current logger will overwrite one already registered from ${e4}`);
              }
              return (0, i.registerGlobal)("diag", l, e3, true);
            };
            e3.setLogger = setLogger;
            e3.disable = () => {
              (0, i.unregisterGlobal)(c, e3);
            };
            e3.createComponentLogger = (e4) => new n.DiagComponentLogger(e4);
            e3.verbose = _logProxy("verbose");
            e3.debug = _logProxy("debug");
            e3.info = _logProxy("info");
            e3.warn = _logProxy("warn");
            e3.error = _logProxy("error");
          }
          static instance() {
            if (!this._instance) {
              this._instance = new DiagAPI();
            }
            return this._instance;
          }
        }
        t2.DiagAPI = DiagAPI;
      }, 262: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.MetricsAPI = void 0;
        const n = r2(586);
        const a = r2(221);
        const o = r2(44);
        const i = "metrics";
        class MetricsAPI {
          constructor() {
          }
          static getInstance() {
            if (!this._instance) {
              this._instance = new MetricsAPI();
            }
            return this._instance;
          }
          setGlobalMeterProvider(e3) {
            return (0, a.registerGlobal)(i, e3, o.DiagAPI.instance());
          }
          getMeterProvider() {
            return (0, a.getGlobal)(i) || n.NOOP_METER_PROVIDER;
          }
          getMeter(e3, t3, r3) {
            return this.getMeterProvider().getMeter(e3, t3, r3);
          }
          disable() {
            (0, a.unregisterGlobal)(i, o.DiagAPI.instance());
          }
        }
        t2.MetricsAPI = MetricsAPI;
      }, 25: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.PropagationAPI = void 0;
        const n = r2(221);
        const a = r2(19);
        const o = r2(92);
        const i = r2(398);
        const c = r2(504);
        const s = r2(44);
        const u = "propagation";
        const l = new a.NoopTextMapPropagator();
        class PropagationAPI {
          constructor() {
            this.createBaggage = c.createBaggage;
            this.getBaggage = i.getBaggage;
            this.getActiveBaggage = i.getActiveBaggage;
            this.setBaggage = i.setBaggage;
            this.deleteBaggage = i.deleteBaggage;
          }
          static getInstance() {
            if (!this._instance) {
              this._instance = new PropagationAPI();
            }
            return this._instance;
          }
          setGlobalPropagator(e3) {
            return (0, n.registerGlobal)(u, e3, s.DiagAPI.instance());
          }
          inject(e3, t3, r3 = o.defaultTextMapSetter) {
            return this._getGlobalPropagator().inject(e3, t3, r3);
          }
          extract(e3, t3, r3 = o.defaultTextMapGetter) {
            return this._getGlobalPropagator().extract(e3, t3, r3);
          }
          fields() {
            return this._getGlobalPropagator().fields();
          }
          disable() {
            (0, n.unregisterGlobal)(u, s.DiagAPI.instance());
          }
          _getGlobalPropagator() {
            return (0, n.getGlobal)(u) || l;
          }
        }
        t2.PropagationAPI = PropagationAPI;
      }, 397: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.TraceAPI = void 0;
        const n = r2(221);
        const a = r2(498);
        const o = r2(477);
        const i = r2(793);
        const c = r2(44);
        const s = "trace";
        class TraceAPI {
          constructor() {
            this._proxyTracerProvider = new a.ProxyTracerProvider();
            this.wrapSpanContext = o.wrapSpanContext;
            this.isSpanContextValid = o.isSpanContextValid;
            this.deleteSpan = i.deleteSpan;
            this.getSpan = i.getSpan;
            this.getActiveSpan = i.getActiveSpan;
            this.getSpanContext = i.getSpanContext;
            this.setSpan = i.setSpan;
            this.setSpanContext = i.setSpanContext;
          }
          static getInstance() {
            if (!this._instance) {
              this._instance = new TraceAPI();
            }
            return this._instance;
          }
          setGlobalTracerProvider(e3) {
            const t3 = (0, n.registerGlobal)(s, this._proxyTracerProvider, c.DiagAPI.instance());
            if (t3) {
              this._proxyTracerProvider.setDelegate(e3);
            }
            return t3;
          }
          getTracerProvider() {
            return (0, n.getGlobal)(s) || this._proxyTracerProvider;
          }
          getTracer(e3, t3) {
            return this.getTracerProvider().getTracer(e3, t3);
          }
          disable() {
            (0, n.unregisterGlobal)(s, c.DiagAPI.instance());
            this._proxyTracerProvider = new a.ProxyTracerProvider();
          }
        }
        t2.TraceAPI = TraceAPI;
      }, 398: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.deleteBaggage = t2.setBaggage = t2.getActiveBaggage = t2.getBaggage = void 0;
        const n = r2(912);
        const a = r2(23);
        const o = (0, a.createContextKey)("OpenTelemetry Baggage Key");
        function getBaggage(e3) {
          return e3.getValue(o) || void 0;
        }
        t2.getBaggage = getBaggage;
        function getActiveBaggage() {
          return getBaggage(n.ContextAPI.getInstance().active());
        }
        t2.getActiveBaggage = getActiveBaggage;
        function setBaggage(e3, t3) {
          return e3.setValue(o, t3);
        }
        t2.setBaggage = setBaggage;
        function deleteBaggage(e3) {
          return e3.deleteValue(o);
        }
        t2.deleteBaggage = deleteBaggage;
      }, 152: (e2, t2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.BaggageImpl = void 0;
        class BaggageImpl {
          constructor(e3) {
            this._entries = e3 ? new Map(e3) : /* @__PURE__ */ new Map();
          }
          getEntry(e3) {
            const t3 = this._entries.get(e3);
            if (!t3) {
              return void 0;
            }
            return Object.assign({}, t3);
          }
          getAllEntries() {
            return Array.from(this._entries.entries()).map((([e3, t3]) => [e3, t3]));
          }
          setEntry(e3, t3) {
            const r2 = new BaggageImpl(this._entries);
            r2._entries.set(e3, t3);
            return r2;
          }
          removeEntry(e3) {
            const t3 = new BaggageImpl(this._entries);
            t3._entries.delete(e3);
            return t3;
          }
          removeEntries(...e3) {
            const t3 = new BaggageImpl(this._entries);
            for (const r2 of e3) {
              t3._entries.delete(r2);
            }
            return t3;
          }
          clear() {
            return new BaggageImpl();
          }
        }
        t2.BaggageImpl = BaggageImpl;
      }, 647: (e2, t2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.baggageEntryMetadataSymbol = void 0;
        t2.baggageEntryMetadataSymbol = /* @__PURE__ */ Symbol("BaggageEntryMetadata");
      }, 504: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.baggageEntryMetadataFromString = t2.createBaggage = void 0;
        const n = r2(44);
        const a = r2(152);
        const o = r2(647);
        const i = n.DiagAPI.instance();
        function createBaggage(e3 = {}) {
          return new a.BaggageImpl(new Map(Object.entries(e3)));
        }
        t2.createBaggage = createBaggage;
        function baggageEntryMetadataFromString(e3) {
          if (typeof e3 !== "string") {
            i.error(`Cannot create baggage metadata from unknown type: ${typeof e3}`);
            e3 = "";
          }
          return { __TYPE__: o.baggageEntryMetadataSymbol, toString() {
            return e3;
          } };
        }
        t2.baggageEntryMetadataFromString = baggageEntryMetadataFromString;
      }, 778: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.context = void 0;
        const n = r2(912);
        t2.context = n.ContextAPI.getInstance();
      }, 108: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.NoopContextManager = void 0;
        const n = r2(23);
        class NoopContextManager {
          active() {
            return n.ROOT_CONTEXT;
          }
          with(e3, t3, r3, ...n2) {
            return t3.call(r3, ...n2);
          }
          bind(e3, t3) {
            return t3;
          }
          enable() {
            return this;
          }
          disable() {
            return this;
          }
        }
        t2.NoopContextManager = NoopContextManager;
      }, 23: (e2, t2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.ROOT_CONTEXT = t2.createContextKey = void 0;
        function createContextKey(e3) {
          return Symbol.for(e3);
        }
        t2.createContextKey = createContextKey;
        class BaseContext {
          constructor(e3) {
            const t3 = this;
            t3._currentContext = e3 ? new Map(e3) : /* @__PURE__ */ new Map();
            t3.getValue = (e4) => t3._currentContext.get(e4);
            t3.setValue = (e4, r2) => {
              const n = new BaseContext(t3._currentContext);
              n._currentContext.set(e4, r2);
              return n;
            };
            t3.deleteValue = (e4) => {
              const r2 = new BaseContext(t3._currentContext);
              r2._currentContext.delete(e4);
              return r2;
            };
          }
        }
        t2.ROOT_CONTEXT = new BaseContext();
      }, 304: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.diag = void 0;
        const n = r2(44);
        t2.diag = n.DiagAPI.instance();
      }, 757: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.DiagComponentLogger = void 0;
        const n = r2(221);
        class DiagComponentLogger {
          constructor(e3) {
            this._namespace = e3.namespace || "DiagComponentLogger";
          }
          debug(...e3) {
            return logProxy("debug", this._namespace, e3);
          }
          error(...e3) {
            return logProxy("error", this._namespace, e3);
          }
          info(...e3) {
            return logProxy("info", this._namespace, e3);
          }
          warn(...e3) {
            return logProxy("warn", this._namespace, e3);
          }
          verbose(...e3) {
            return logProxy("verbose", this._namespace, e3);
          }
        }
        t2.DiagComponentLogger = DiagComponentLogger;
        function logProxy(e3, t3, r3) {
          const a = (0, n.getGlobal)("diag");
          if (!a) {
            return;
          }
          r3.unshift(t3);
          return a[e3](...r3);
        }
      }, 83: (e2, t2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.DiagConsoleLogger = void 0;
        const r2 = [{ n: "error", c: "error" }, { n: "warn", c: "warn" }, { n: "info", c: "info" }, { n: "debug", c: "debug" }, { n: "verbose", c: "trace" }];
        class DiagConsoleLogger {
          constructor() {
            function _consoleFunc(e3) {
              return function(...t3) {
                if (console) {
                  let r3 = console[e3];
                  if (typeof r3 !== "function") {
                    r3 = console.log;
                  }
                  if (typeof r3 === "function") {
                    return r3.apply(console, t3);
                  }
                }
              };
            }
            for (let e3 = 0; e3 < r2.length; e3++) {
              this[r2[e3].n] = _consoleFunc(r2[e3].c);
            }
          }
        }
        t2.DiagConsoleLogger = DiagConsoleLogger;
      }, 412: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.createLogLevelDiagLogger = void 0;
        const n = r2(711);
        function createLogLevelDiagLogger(e3, t3) {
          if (e3 < n.DiagLogLevel.NONE) {
            e3 = n.DiagLogLevel.NONE;
          } else if (e3 > n.DiagLogLevel.ALL) {
            e3 = n.DiagLogLevel.ALL;
          }
          t3 = t3 || {};
          function _filterFunc(r3, n2) {
            const a = t3[r3];
            if (typeof a === "function" && e3 >= n2) {
              return a.bind(t3);
            }
            return function() {
            };
          }
          return { error: _filterFunc("error", n.DiagLogLevel.ERROR), warn: _filterFunc("warn", n.DiagLogLevel.WARN), info: _filterFunc("info", n.DiagLogLevel.INFO), debug: _filterFunc("debug", n.DiagLogLevel.DEBUG), verbose: _filterFunc("verbose", n.DiagLogLevel.VERBOSE) };
        }
        t2.createLogLevelDiagLogger = createLogLevelDiagLogger;
      }, 711: (e2, t2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.DiagLogLevel = void 0;
        var r2;
        (function(e3) {
          e3[e3["NONE"] = 0] = "NONE";
          e3[e3["ERROR"] = 30] = "ERROR";
          e3[e3["WARN"] = 50] = "WARN";
          e3[e3["INFO"] = 60] = "INFO";
          e3[e3["DEBUG"] = 70] = "DEBUG";
          e3[e3["VERBOSE"] = 80] = "VERBOSE";
          e3[e3["ALL"] = 9999] = "ALL";
        })(r2 = t2.DiagLogLevel || (t2.DiagLogLevel = {}));
      }, 221: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.unregisterGlobal = t2.getGlobal = t2.registerGlobal = void 0;
        const n = r2(678);
        const a = r2(652);
        const o = r2(662);
        const i = a.VERSION.split(".")[0];
        const c = /* @__PURE__ */ Symbol.for(`opentelemetry.js.api.${i}`);
        const s = n._globalThis;
        function registerGlobal(e3, t3, r3, n2 = false) {
          var o2;
          const i2 = s[c] = (o2 = s[c]) !== null && o2 !== void 0 ? o2 : { version: a.VERSION };
          if (!n2 && i2[e3]) {
            const t4 = new Error(`@opentelemetry/api: Attempted duplicate registration of API: ${e3}`);
            r3.error(t4.stack || t4.message);
            return false;
          }
          if (i2.version !== a.VERSION) {
            const t4 = new Error(`@opentelemetry/api: Registration of version v${i2.version} for ${e3} does not match previously registered API v${a.VERSION}`);
            r3.error(t4.stack || t4.message);
            return false;
          }
          i2[e3] = t3;
          r3.debug(`@opentelemetry/api: Registered a global for ${e3} v${a.VERSION}.`);
          return true;
        }
        t2.registerGlobal = registerGlobal;
        function getGlobal(e3) {
          var t3, r3;
          const n2 = (t3 = s[c]) === null || t3 === void 0 ? void 0 : t3.version;
          if (!n2 || !(0, o.isCompatible)(n2)) {
            return;
          }
          return (r3 = s[c]) === null || r3 === void 0 ? void 0 : r3[e3];
        }
        t2.getGlobal = getGlobal;
        function unregisterGlobal(e3, t3) {
          t3.debug(`@opentelemetry/api: Unregistering a global for ${e3} v${a.VERSION}.`);
          const r3 = s[c];
          if (r3) {
            delete r3[e3];
          }
        }
        t2.unregisterGlobal = unregisterGlobal;
      }, 662: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.isCompatible = t2._makeCompatibilityCheck = void 0;
        const n = r2(652);
        const a = /^(\d+)\.(\d+)\.(\d+)(-(.+))?$/;
        function _makeCompatibilityCheck(e3) {
          const t3 = /* @__PURE__ */ new Set([e3]);
          const r3 = /* @__PURE__ */ new Set();
          const n2 = e3.match(a);
          if (!n2) {
            return () => false;
          }
          const o = { major: +n2[1], minor: +n2[2], patch: +n2[3], prerelease: n2[4] };
          if (o.prerelease != null) {
            return function isExactmatch(t4) {
              return t4 === e3;
            };
          }
          function _reject(e4) {
            r3.add(e4);
            return false;
          }
          function _accept(e4) {
            t3.add(e4);
            return true;
          }
          return function isCompatible(e4) {
            if (t3.has(e4)) {
              return true;
            }
            if (r3.has(e4)) {
              return false;
            }
            const n3 = e4.match(a);
            if (!n3) {
              return _reject(e4);
            }
            const i = { major: +n3[1], minor: +n3[2], patch: +n3[3], prerelease: n3[4] };
            if (i.prerelease != null) {
              return _reject(e4);
            }
            if (o.major !== i.major) {
              return _reject(e4);
            }
            if (o.major === 0) {
              if (o.minor === i.minor && o.patch <= i.patch) {
                return _accept(e4);
              }
              return _reject(e4);
            }
            if (o.minor <= i.minor) {
              return _accept(e4);
            }
            return _reject(e4);
          };
        }
        t2._makeCompatibilityCheck = _makeCompatibilityCheck;
        t2.isCompatible = _makeCompatibilityCheck(n.VERSION);
      }, 120: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.metrics = void 0;
        const n = r2(262);
        t2.metrics = n.MetricsAPI.getInstance();
      }, 532: (e2, t2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.ValueType = void 0;
        var r2;
        (function(e3) {
          e3[e3["INT"] = 0] = "INT";
          e3[e3["DOUBLE"] = 1] = "DOUBLE";
        })(r2 = t2.ValueType || (t2.ValueType = {}));
      }, 440: (e2, t2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.createNoopMeter = t2.NOOP_OBSERVABLE_UP_DOWN_COUNTER_METRIC = t2.NOOP_OBSERVABLE_GAUGE_METRIC = t2.NOOP_OBSERVABLE_COUNTER_METRIC = t2.NOOP_UP_DOWN_COUNTER_METRIC = t2.NOOP_HISTOGRAM_METRIC = t2.NOOP_COUNTER_METRIC = t2.NOOP_METER = t2.NoopObservableUpDownCounterMetric = t2.NoopObservableGaugeMetric = t2.NoopObservableCounterMetric = t2.NoopObservableMetric = t2.NoopHistogramMetric = t2.NoopUpDownCounterMetric = t2.NoopCounterMetric = t2.NoopMetric = t2.NoopMeter = void 0;
        class NoopMeter {
          constructor() {
          }
          createHistogram(e3, r2) {
            return t2.NOOP_HISTOGRAM_METRIC;
          }
          createCounter(e3, r2) {
            return t2.NOOP_COUNTER_METRIC;
          }
          createUpDownCounter(e3, r2) {
            return t2.NOOP_UP_DOWN_COUNTER_METRIC;
          }
          createObservableGauge(e3, r2) {
            return t2.NOOP_OBSERVABLE_GAUGE_METRIC;
          }
          createObservableCounter(e3, r2) {
            return t2.NOOP_OBSERVABLE_COUNTER_METRIC;
          }
          createObservableUpDownCounter(e3, r2) {
            return t2.NOOP_OBSERVABLE_UP_DOWN_COUNTER_METRIC;
          }
          addBatchObservableCallback(e3, t3) {
          }
          removeBatchObservableCallback(e3) {
          }
        }
        t2.NoopMeter = NoopMeter;
        class NoopMetric {
        }
        t2.NoopMetric = NoopMetric;
        class NoopCounterMetric extends NoopMetric {
          add(e3, t3) {
          }
        }
        t2.NoopCounterMetric = NoopCounterMetric;
        class NoopUpDownCounterMetric extends NoopMetric {
          add(e3, t3) {
          }
        }
        t2.NoopUpDownCounterMetric = NoopUpDownCounterMetric;
        class NoopHistogramMetric extends NoopMetric {
          record(e3, t3) {
          }
        }
        t2.NoopHistogramMetric = NoopHistogramMetric;
        class NoopObservableMetric {
          addCallback(e3) {
          }
          removeCallback(e3) {
          }
        }
        t2.NoopObservableMetric = NoopObservableMetric;
        class NoopObservableCounterMetric extends NoopObservableMetric {
        }
        t2.NoopObservableCounterMetric = NoopObservableCounterMetric;
        class NoopObservableGaugeMetric extends NoopObservableMetric {
        }
        t2.NoopObservableGaugeMetric = NoopObservableGaugeMetric;
        class NoopObservableUpDownCounterMetric extends NoopObservableMetric {
        }
        t2.NoopObservableUpDownCounterMetric = NoopObservableUpDownCounterMetric;
        t2.NOOP_METER = new NoopMeter();
        t2.NOOP_COUNTER_METRIC = new NoopCounterMetric();
        t2.NOOP_HISTOGRAM_METRIC = new NoopHistogramMetric();
        t2.NOOP_UP_DOWN_COUNTER_METRIC = new NoopUpDownCounterMetric();
        t2.NOOP_OBSERVABLE_COUNTER_METRIC = new NoopObservableCounterMetric();
        t2.NOOP_OBSERVABLE_GAUGE_METRIC = new NoopObservableGaugeMetric();
        t2.NOOP_OBSERVABLE_UP_DOWN_COUNTER_METRIC = new NoopObservableUpDownCounterMetric();
        function createNoopMeter() {
          return t2.NOOP_METER;
        }
        t2.createNoopMeter = createNoopMeter;
      }, 586: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.NOOP_METER_PROVIDER = t2.NoopMeterProvider = void 0;
        const n = r2(440);
        class NoopMeterProvider {
          getMeter(e3, t3, r3) {
            return n.NOOP_METER;
          }
        }
        t2.NoopMeterProvider = NoopMeterProvider;
        t2.NOOP_METER_PROVIDER = new NoopMeterProvider();
      }, 678: function(e2, t2, r2) {
        var n = this && this.__createBinding || (Object.create ? function(e3, t3, r3, n2) {
          if (n2 === void 0) n2 = r3;
          Object.defineProperty(e3, n2, { enumerable: true, get: function() {
            return t3[r3];
          } });
        } : function(e3, t3, r3, n2) {
          if (n2 === void 0) n2 = r3;
          e3[n2] = t3[r3];
        });
        var a = this && this.__exportStar || function(e3, t3) {
          for (var r3 in e3) if (r3 !== "default" && !Object.prototype.hasOwnProperty.call(t3, r3)) n(t3, e3, r3);
        };
        Object.defineProperty(t2, "__esModule", { value: true });
        a(r2(59), t2);
      }, 460: (e2, t2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2._globalThis = void 0;
        t2._globalThis = typeof globalThis === "object" ? globalThis : global;
      }, 59: function(e2, t2, r2) {
        var n = this && this.__createBinding || (Object.create ? function(e3, t3, r3, n2) {
          if (n2 === void 0) n2 = r3;
          Object.defineProperty(e3, n2, { enumerable: true, get: function() {
            return t3[r3];
          } });
        } : function(e3, t3, r3, n2) {
          if (n2 === void 0) n2 = r3;
          e3[n2] = t3[r3];
        });
        var a = this && this.__exportStar || function(e3, t3) {
          for (var r3 in e3) if (r3 !== "default" && !Object.prototype.hasOwnProperty.call(t3, r3)) n(t3, e3, r3);
        };
        Object.defineProperty(t2, "__esModule", { value: true });
        a(r2(460), t2);
      }, 27: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.propagation = void 0;
        const n = r2(25);
        t2.propagation = n.PropagationAPI.getInstance();
      }, 19: (e2, t2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.NoopTextMapPropagator = void 0;
        class NoopTextMapPropagator {
          inject(e3, t3) {
          }
          extract(e3, t3) {
            return e3;
          }
          fields() {
            return [];
          }
        }
        t2.NoopTextMapPropagator = NoopTextMapPropagator;
      }, 92: (e2, t2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.defaultTextMapSetter = t2.defaultTextMapGetter = void 0;
        t2.defaultTextMapGetter = { get(e3, t3) {
          if (e3 == null) {
            return void 0;
          }
          return e3[t3];
        }, keys(e3) {
          if (e3 == null) {
            return [];
          }
          return Object.keys(e3);
        } };
        t2.defaultTextMapSetter = { set(e3, t3, r2) {
          if (e3 == null) {
            return;
          }
          e3[t3] = r2;
        } };
      }, 816: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.trace = void 0;
        const n = r2(397);
        t2.trace = n.TraceAPI.getInstance();
      }, 374: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.NonRecordingSpan = void 0;
        const n = r2(546);
        class NonRecordingSpan {
          constructor(e3 = n.INVALID_SPAN_CONTEXT) {
            this._spanContext = e3;
          }
          spanContext() {
            return this._spanContext;
          }
          setAttribute(e3, t3) {
            return this;
          }
          setAttributes(e3) {
            return this;
          }
          addEvent(e3, t3) {
            return this;
          }
          setStatus(e3) {
            return this;
          }
          updateName(e3) {
            return this;
          }
          end(e3) {
          }
          isRecording() {
            return false;
          }
          recordException(e3, t3) {
          }
        }
        t2.NonRecordingSpan = NonRecordingSpan;
      }, 637: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.NoopTracer = void 0;
        const n = r2(912);
        const a = r2(793);
        const o = r2(374);
        const i = r2(477);
        const c = n.ContextAPI.getInstance();
        class NoopTracer {
          startSpan(e3, t3, r3 = c.active()) {
            const n2 = Boolean(t3 === null || t3 === void 0 ? void 0 : t3.root);
            if (n2) {
              return new o.NonRecordingSpan();
            }
            const s = r3 && (0, a.getSpanContext)(r3);
            if (isSpanContext(s) && (0, i.isSpanContextValid)(s)) {
              return new o.NonRecordingSpan(s);
            } else {
              return new o.NonRecordingSpan();
            }
          }
          startActiveSpan(e3, t3, r3, n2) {
            let o2;
            let i2;
            let s;
            if (arguments.length < 2) {
              return;
            } else if (arguments.length === 2) {
              s = t3;
            } else if (arguments.length === 3) {
              o2 = t3;
              s = r3;
            } else {
              o2 = t3;
              i2 = r3;
              s = n2;
            }
            const u = i2 !== null && i2 !== void 0 ? i2 : c.active();
            const l = this.startSpan(e3, o2, u);
            const g = (0, a.setSpan)(u, l);
            return c.with(g, s, void 0, l);
          }
        }
        t2.NoopTracer = NoopTracer;
        function isSpanContext(e3) {
          return typeof e3 === "object" && typeof e3["spanId"] === "string" && typeof e3["traceId"] === "string" && typeof e3["traceFlags"] === "number";
        }
      }, 76: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.NoopTracerProvider = void 0;
        const n = r2(637);
        class NoopTracerProvider {
          getTracer(e3, t3, r3) {
            return new n.NoopTracer();
          }
        }
        t2.NoopTracerProvider = NoopTracerProvider;
      }, 779: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.ProxyTracer = void 0;
        const n = r2(637);
        const a = new n.NoopTracer();
        class ProxyTracer {
          constructor(e3, t3, r3, n2) {
            this._provider = e3;
            this.name = t3;
            this.version = r3;
            this.options = n2;
          }
          startSpan(e3, t3, r3) {
            return this._getTracer().startSpan(e3, t3, r3);
          }
          startActiveSpan(e3, t3, r3, n2) {
            const a2 = this._getTracer();
            return Reflect.apply(a2.startActiveSpan, a2, arguments);
          }
          _getTracer() {
            if (this._delegate) {
              return this._delegate;
            }
            const e3 = this._provider.getDelegateTracer(this.name, this.version, this.options);
            if (!e3) {
              return a;
            }
            this._delegate = e3;
            return this._delegate;
          }
        }
        t2.ProxyTracer = ProxyTracer;
      }, 498: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.ProxyTracerProvider = void 0;
        const n = r2(779);
        const a = r2(76);
        const o = new a.NoopTracerProvider();
        class ProxyTracerProvider {
          getTracer(e3, t3, r3) {
            var a2;
            return (a2 = this.getDelegateTracer(e3, t3, r3)) !== null && a2 !== void 0 ? a2 : new n.ProxyTracer(this, e3, t3, r3);
          }
          getDelegate() {
            var e3;
            return (e3 = this._delegate) !== null && e3 !== void 0 ? e3 : o;
          }
          setDelegate(e3) {
            this._delegate = e3;
          }
          getDelegateTracer(e3, t3, r3) {
            var n2;
            return (n2 = this._delegate) === null || n2 === void 0 ? void 0 : n2.getTracer(e3, t3, r3);
          }
        }
        t2.ProxyTracerProvider = ProxyTracerProvider;
      }, 312: (e2, t2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.SamplingDecision = void 0;
        var r2;
        (function(e3) {
          e3[e3["NOT_RECORD"] = 0] = "NOT_RECORD";
          e3[e3["RECORD"] = 1] = "RECORD";
          e3[e3["RECORD_AND_SAMPLED"] = 2] = "RECORD_AND_SAMPLED";
        })(r2 = t2.SamplingDecision || (t2.SamplingDecision = {}));
      }, 793: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.getSpanContext = t2.setSpanContext = t2.deleteSpan = t2.setSpan = t2.getActiveSpan = t2.getSpan = void 0;
        const n = r2(23);
        const a = r2(374);
        const o = r2(912);
        const i = (0, n.createContextKey)("OpenTelemetry Context Key SPAN");
        function getSpan(e3) {
          return e3.getValue(i) || void 0;
        }
        t2.getSpan = getSpan;
        function getActiveSpan() {
          return getSpan(o.ContextAPI.getInstance().active());
        }
        t2.getActiveSpan = getActiveSpan;
        function setSpan(e3, t3) {
          return e3.setValue(i, t3);
        }
        t2.setSpan = setSpan;
        function deleteSpan(e3) {
          return e3.deleteValue(i);
        }
        t2.deleteSpan = deleteSpan;
        function setSpanContext(e3, t3) {
          return setSpan(e3, new a.NonRecordingSpan(t3));
        }
        t2.setSpanContext = setSpanContext;
        function getSpanContext(e3) {
          var t3;
          return (t3 = getSpan(e3)) === null || t3 === void 0 ? void 0 : t3.spanContext();
        }
        t2.getSpanContext = getSpanContext;
      }, 285: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.TraceStateImpl = void 0;
        const n = r2(240);
        const a = 32;
        const o = 512;
        const i = ",";
        const c = "=";
        class TraceStateImpl {
          constructor(e3) {
            this._internalState = /* @__PURE__ */ new Map();
            if (e3) this._parse(e3);
          }
          set(e3, t3) {
            const r3 = this._clone();
            if (r3._internalState.has(e3)) {
              r3._internalState.delete(e3);
            }
            r3._internalState.set(e3, t3);
            return r3;
          }
          unset(e3) {
            const t3 = this._clone();
            t3._internalState.delete(e3);
            return t3;
          }
          get(e3) {
            return this._internalState.get(e3);
          }
          serialize() {
            return this._keys().reduce(((e3, t3) => {
              e3.push(t3 + c + this.get(t3));
              return e3;
            }), []).join(i);
          }
          _parse(e3) {
            if (e3.length > o) return;
            this._internalState = e3.split(i).reverse().reduce(((e4, t3) => {
              const r3 = t3.trim();
              const a2 = r3.indexOf(c);
              if (a2 !== -1) {
                const o2 = r3.slice(0, a2);
                const i2 = r3.slice(a2 + 1, t3.length);
                if ((0, n.validateKey)(o2) && (0, n.validateValue)(i2)) {
                  e4.set(o2, i2);
                } else {
                }
              }
              return e4;
            }), /* @__PURE__ */ new Map());
            if (this._internalState.size > a) {
              this._internalState = new Map(Array.from(this._internalState.entries()).reverse().slice(0, a));
            }
          }
          _keys() {
            return Array.from(this._internalState.keys()).reverse();
          }
          _clone() {
            const e3 = new TraceStateImpl();
            e3._internalState = new Map(this._internalState);
            return e3;
          }
        }
        t2.TraceStateImpl = TraceStateImpl;
      }, 240: (e2, t2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.validateValue = t2.validateKey = void 0;
        const r2 = "[_0-9a-z-*/]";
        const n = `[a-z]${r2}{0,255}`;
        const a = `[a-z0-9]${r2}{0,240}@[a-z]${r2}{0,13}`;
        const o = new RegExp(`^(?:${n}|${a})$`);
        const i = /^[ -~]{0,255}[!-~]$/;
        const c = /,|=/;
        function validateKey(e3) {
          return o.test(e3);
        }
        t2.validateKey = validateKey;
        function validateValue(e3) {
          return i.test(e3) && !c.test(e3);
        }
        t2.validateValue = validateValue;
      }, 87: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.createTraceState = void 0;
        const n = r2(285);
        function createTraceState(e3) {
          return new n.TraceStateImpl(e3);
        }
        t2.createTraceState = createTraceState;
      }, 546: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.INVALID_SPAN_CONTEXT = t2.INVALID_TRACEID = t2.INVALID_SPANID = void 0;
        const n = r2(731);
        t2.INVALID_SPANID = "0000000000000000";
        t2.INVALID_TRACEID = "00000000000000000000000000000000";
        t2.INVALID_SPAN_CONTEXT = { traceId: t2.INVALID_TRACEID, spanId: t2.INVALID_SPANID, traceFlags: n.TraceFlags.NONE };
      }, 613: (e2, t2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.SpanKind = void 0;
        var r2;
        (function(e3) {
          e3[e3["INTERNAL"] = 0] = "INTERNAL";
          e3[e3["SERVER"] = 1] = "SERVER";
          e3[e3["CLIENT"] = 2] = "CLIENT";
          e3[e3["PRODUCER"] = 3] = "PRODUCER";
          e3[e3["CONSUMER"] = 4] = "CONSUMER";
        })(r2 = t2.SpanKind || (t2.SpanKind = {}));
      }, 477: (e2, t2, r2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.wrapSpanContext = t2.isSpanContextValid = t2.isValidSpanId = t2.isValidTraceId = void 0;
        const n = r2(546);
        const a = r2(374);
        const o = /^([0-9a-f]{32})$/i;
        const i = /^[0-9a-f]{16}$/i;
        function isValidTraceId(e3) {
          return o.test(e3) && e3 !== n.INVALID_TRACEID;
        }
        t2.isValidTraceId = isValidTraceId;
        function isValidSpanId(e3) {
          return i.test(e3) && e3 !== n.INVALID_SPANID;
        }
        t2.isValidSpanId = isValidSpanId;
        function isSpanContextValid(e3) {
          return isValidTraceId(e3.traceId) && isValidSpanId(e3.spanId);
        }
        t2.isSpanContextValid = isSpanContextValid;
        function wrapSpanContext(e3) {
          return new a.NonRecordingSpan(e3);
        }
        t2.wrapSpanContext = wrapSpanContext;
      }, 854: (e2, t2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.SpanStatusCode = void 0;
        var r2;
        (function(e3) {
          e3[e3["UNSET"] = 0] = "UNSET";
          e3[e3["OK"] = 1] = "OK";
          e3[e3["ERROR"] = 2] = "ERROR";
        })(r2 = t2.SpanStatusCode || (t2.SpanStatusCode = {}));
      }, 731: (e2, t2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.TraceFlags = void 0;
        var r2;
        (function(e3) {
          e3[e3["NONE"] = 0] = "NONE";
          e3[e3["SAMPLED"] = 1] = "SAMPLED";
        })(r2 = t2.TraceFlags || (t2.TraceFlags = {}));
      }, 652: (e2, t2) => {
        Object.defineProperty(t2, "__esModule", { value: true });
        t2.VERSION = void 0;
        t2.VERSION = "1.6.0";
      } };
      var t = {};
      function __nccwpck_require__2(r2) {
        var n = t[r2];
        if (n !== void 0) {
          return n.exports;
        }
        var a = t[r2] = { exports: {} };
        var o = true;
        try {
          e[r2].call(a.exports, a, a.exports, __nccwpck_require__2);
          o = false;
        } finally {
          if (o) delete t[r2];
        }
        return a.exports;
      }
      if (typeof __nccwpck_require__2 !== "undefined") __nccwpck_require__2.ab = __dirname + "/";
      var r = {};
      (() => {
        var e2 = r;
        Object.defineProperty(e2, "__esModule", { value: true });
        e2.trace = e2.propagation = e2.metrics = e2.diag = e2.context = e2.INVALID_SPAN_CONTEXT = e2.INVALID_TRACEID = e2.INVALID_SPANID = e2.isValidSpanId = e2.isValidTraceId = e2.isSpanContextValid = e2.createTraceState = e2.TraceFlags = e2.SpanStatusCode = e2.SpanKind = e2.SamplingDecision = e2.ProxyTracerProvider = e2.ProxyTracer = e2.defaultTextMapSetter = e2.defaultTextMapGetter = e2.ValueType = e2.createNoopMeter = e2.DiagLogLevel = e2.DiagConsoleLogger = e2.ROOT_CONTEXT = e2.createContextKey = e2.baggageEntryMetadataFromString = void 0;
        var t2 = __nccwpck_require__2(504);
        Object.defineProperty(e2, "baggageEntryMetadataFromString", { enumerable: true, get: function() {
          return t2.baggageEntryMetadataFromString;
        } });
        var n = __nccwpck_require__2(23);
        Object.defineProperty(e2, "createContextKey", { enumerable: true, get: function() {
          return n.createContextKey;
        } });
        Object.defineProperty(e2, "ROOT_CONTEXT", { enumerable: true, get: function() {
          return n.ROOT_CONTEXT;
        } });
        var a = __nccwpck_require__2(83);
        Object.defineProperty(e2, "DiagConsoleLogger", { enumerable: true, get: function() {
          return a.DiagConsoleLogger;
        } });
        var o = __nccwpck_require__2(711);
        Object.defineProperty(e2, "DiagLogLevel", { enumerable: true, get: function() {
          return o.DiagLogLevel;
        } });
        var i = __nccwpck_require__2(440);
        Object.defineProperty(e2, "createNoopMeter", { enumerable: true, get: function() {
          return i.createNoopMeter;
        } });
        var c = __nccwpck_require__2(532);
        Object.defineProperty(e2, "ValueType", { enumerable: true, get: function() {
          return c.ValueType;
        } });
        var s = __nccwpck_require__2(92);
        Object.defineProperty(e2, "defaultTextMapGetter", { enumerable: true, get: function() {
          return s.defaultTextMapGetter;
        } });
        Object.defineProperty(e2, "defaultTextMapSetter", { enumerable: true, get: function() {
          return s.defaultTextMapSetter;
        } });
        var u = __nccwpck_require__2(779);
        Object.defineProperty(e2, "ProxyTracer", { enumerable: true, get: function() {
          return u.ProxyTracer;
        } });
        var l = __nccwpck_require__2(498);
        Object.defineProperty(e2, "ProxyTracerProvider", { enumerable: true, get: function() {
          return l.ProxyTracerProvider;
        } });
        var g = __nccwpck_require__2(312);
        Object.defineProperty(e2, "SamplingDecision", { enumerable: true, get: function() {
          return g.SamplingDecision;
        } });
        var p = __nccwpck_require__2(613);
        Object.defineProperty(e2, "SpanKind", { enumerable: true, get: function() {
          return p.SpanKind;
        } });
        var d = __nccwpck_require__2(854);
        Object.defineProperty(e2, "SpanStatusCode", { enumerable: true, get: function() {
          return d.SpanStatusCode;
        } });
        var _ = __nccwpck_require__2(731);
        Object.defineProperty(e2, "TraceFlags", { enumerable: true, get: function() {
          return _.TraceFlags;
        } });
        var f = __nccwpck_require__2(87);
        Object.defineProperty(e2, "createTraceState", { enumerable: true, get: function() {
          return f.createTraceState;
        } });
        var b = __nccwpck_require__2(477);
        Object.defineProperty(e2, "isSpanContextValid", { enumerable: true, get: function() {
          return b.isSpanContextValid;
        } });
        Object.defineProperty(e2, "isValidTraceId", { enumerable: true, get: function() {
          return b.isValidTraceId;
        } });
        Object.defineProperty(e2, "isValidSpanId", { enumerable: true, get: function() {
          return b.isValidSpanId;
        } });
        var v = __nccwpck_require__2(546);
        Object.defineProperty(e2, "INVALID_SPANID", { enumerable: true, get: function() {
          return v.INVALID_SPANID;
        } });
        Object.defineProperty(e2, "INVALID_TRACEID", { enumerable: true, get: function() {
          return v.INVALID_TRACEID;
        } });
        Object.defineProperty(e2, "INVALID_SPAN_CONTEXT", { enumerable: true, get: function() {
          return v.INVALID_SPAN_CONTEXT;
        } });
        const O = __nccwpck_require__2(778);
        Object.defineProperty(e2, "context", { enumerable: true, get: function() {
          return O.context;
        } });
        const P = __nccwpck_require__2(304);
        Object.defineProperty(e2, "diag", { enumerable: true, get: function() {
          return P.diag;
        } });
        const N = __nccwpck_require__2(120);
        Object.defineProperty(e2, "metrics", { enumerable: true, get: function() {
          return N.metrics;
        } });
        const S = __nccwpck_require__2(27);
        Object.defineProperty(e2, "propagation", { enumerable: true, get: function() {
          return S.propagation;
        } });
        const C = __nccwpck_require__2(816);
        Object.defineProperty(e2, "trace", { enumerable: true, get: function() {
          return C.trace;
        } });
        e2["default"] = { context: O.context, diag: P.diag, metrics: N.metrics, propagation: S.propagation, trace: C.trace };
      })();
      module.exports = r;
    })();
  }
});

// .open-next/middleware/node_modules/next/dist/server/lib/router-utils/instrumentation-node-extensions.js
var require_instrumentation_node_extensions = __commonJS({
  ".open-next/middleware/node_modules/next/dist/server/lib/router-utils/instrumentation-node-extensions.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    Object.defineProperty(exports, "afterRegistration", {
      enumerable: true,
      get: function() {
        return afterRegistration;
      }
    });
    var _workunitasyncstorageexternal = require_work_unit_async_storage_external();
    var _invarianterror = require_invariant_error();
    var _clientandserverreferences = require_client_and_server_references();
    function afterRegistration() {
      if (true) {
        throw new _invarianterror.InvariantError("Node.js instrumentation extensions should not be loaded in the Edge runtime.");
      }
      extendTracerProviderForCacheComponents();
    }
    function isProxyTracerProvider(provider) {
      return "getDelegateTracer" in provider && typeof provider.getDelegateTracer === "function";
    }
    function extendTracerProviderForCacheComponents() {
      let api;
      try {
        api = require_api();
      } catch (err) {
        api = require_api();
      }
      const provider = api.trace.getTracerProvider();
      const originalGetTracer = provider.getTracer.bind(provider);
      provider.getTracer = (...args) => {
        return instrumentTracerForCacheComponents(originalGetTracer.apply(provider, args));
      };
      if (isProxyTracerProvider(provider)) {
        const originalGetDelegateTracer = provider.getDelegateTracer.bind(provider);
        provider.getDelegateTracer = (...args) => {
          const tracer = originalGetDelegateTracer(...args);
          return tracer === void 0 ? void 0 : instrumentTracerForCacheComponents(tracer);
        };
      }
    }
    function instrumentTracerForCacheComponents(tracer) {
      if (WeakTracers.has(tracer)) {
        return tracer;
      }
      const originalStartSpan = tracer.startSpan;
      tracer.startSpan = (...startSpanArgs) => {
        return _workunitasyncstorageexternal.workUnitAsyncStorage.exit(() => originalStartSpan.apply(tracer, startSpanArgs));
      };
      const originalStartActiveSpan = tracer.startActiveSpan;
      tracer.startActiveSpan = (...startActiveSpanArgs) => {
        const workUnitStore = _workunitasyncstorageexternal.workUnitAsyncStorage.getStore();
        if (!workUnitStore) {
          return originalStartActiveSpan.apply(tracer, startActiveSpanArgs);
        }
        let fnIdx = 0;
        if (startActiveSpanArgs.length === 2 && typeof startActiveSpanArgs[1] === "function") {
          fnIdx = 1;
        } else if (startActiveSpanArgs.length === 3 && typeof startActiveSpanArgs[2] === "function") {
          fnIdx = 2;
        } else if (startActiveSpanArgs.length > 3 && typeof startActiveSpanArgs[3] === "function") {
          fnIdx = 3;
        }
        if (fnIdx) {
          const originalFn = startActiveSpanArgs[fnIdx];
          if ((0, _clientandserverreferences.isUseCacheFunction)(originalFn)) {
            console.error("A Cache Function (`use cache`) was passed to startActiveSpan which means it will receive a Span argument with a possibly random ID on every invocation leading to cache misses. Provide a wrapping function around the Cache Function that does not forward the Span argument to avoid this issue.");
          }
          startActiveSpanArgs[fnIdx] = withWorkUnitContext(workUnitStore, originalFn);
        }
        return _workunitasyncstorageexternal.workUnitAsyncStorage.exit(() => {
          return originalStartActiveSpan.apply(tracer, startActiveSpanArgs);
        });
      };
      WeakTracers.add(tracer);
      return tracer;
    }
    var WeakTracers = /* @__PURE__ */ new WeakSet();
    function withWorkUnitContext(workUnitStore, fn) {
      return (...args) => _workunitasyncstorageexternal.workUnitAsyncStorage.run(workUnitStore, fn, ...args);
    }
  }
});

// .open-next/middleware/node_modules/next/dist/server/lib/trace/constants.js
var require_constants2 = __commonJS({
  ".open-next/middleware/node_modules/next/dist/server/lib/trace/constants.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    function _export(target, all) {
      for (var name in all) Object.defineProperty(target, name, {
        enumerable: true,
        get: all[name]
      });
    }
    _export(exports, {
      AppRenderSpan: function() {
        return AppRenderSpan;
      },
      AppRouteRouteHandlersSpan: function() {
        return AppRouteRouteHandlersSpan;
      },
      AppRouteRouteModuleSpan: function() {
        return AppRouteRouteModuleSpan;
      },
      BaseServerSpan: function() {
        return BaseServerSpan;
      },
      DevBundlerServiceSpan: function() {
        return DevBundlerServiceSpan;
      },
      InstrumentationSpan: function() {
        return InstrumentationSpan;
      },
      LoadComponentsSpan: function() {
        return LoadComponentsSpan;
      },
      LogSpanAllowList: function() {
        return LogSpanAllowList;
      },
      MiddlewareSpan: function() {
        return MiddlewareSpan;
      },
      NextNodeServerSpan: function() {
        return NextNodeServerSpan;
      },
      NextServerSpan: function() {
        return NextServerSpan;
      },
      NextSpan: function() {
        return NextSpan;
      },
      NextVanillaSpanAllowlist: function() {
        return NextVanillaSpanAllowlist;
      },
      NodeSpan: function() {
        return NodeSpan;
      },
      RenderSpan: function() {
        return RenderSpan;
      },
      ResolveMetadataSpan: function() {
        return ResolveMetadataSpan;
      },
      RouteModuleSpan: function() {
        return RouteModuleSpan;
      },
      RouterSpan: function() {
        return RouterSpan;
      },
      StartServerSpan: function() {
        return StartServerSpan;
      }
    });
    var BaseServerSpan = /* @__PURE__ */ (function(BaseServerSpan2) {
      BaseServerSpan2["handleRequest"] = "BaseServer.handleRequest";
      BaseServerSpan2["run"] = "BaseServer.run";
      BaseServerSpan2["pipe"] = "BaseServer.pipe";
      BaseServerSpan2["getStaticHTML"] = "BaseServer.getStaticHTML";
      BaseServerSpan2["render"] = "BaseServer.render";
      BaseServerSpan2["renderToResponseWithComponents"] = "BaseServer.renderToResponseWithComponents";
      BaseServerSpan2["renderToResponse"] = "BaseServer.renderToResponse";
      BaseServerSpan2["renderToHTML"] = "BaseServer.renderToHTML";
      BaseServerSpan2["renderError"] = "BaseServer.renderError";
      BaseServerSpan2["renderErrorToResponse"] = "BaseServer.renderErrorToResponse";
      BaseServerSpan2["renderErrorToHTML"] = "BaseServer.renderErrorToHTML";
      BaseServerSpan2["render404"] = "BaseServer.render404";
      return BaseServerSpan2;
    })(BaseServerSpan || {});
    var LoadComponentsSpan = /* @__PURE__ */ (function(LoadComponentsSpan2) {
      LoadComponentsSpan2["loadDefaultErrorComponents"] = "LoadComponents.loadDefaultErrorComponents";
      LoadComponentsSpan2["loadComponents"] = "LoadComponents.loadComponents";
      LoadComponentsSpan2["loadRouteModule"] = "LoadComponents.loadRouteModule";
      return LoadComponentsSpan2;
    })(LoadComponentsSpan || {});
    var InstrumentationSpan = /* @__PURE__ */ (function(InstrumentationSpan2) {
      InstrumentationSpan2["loadModule"] = "Instrumentation.loadModule";
      InstrumentationSpan2["register"] = "Instrumentation.register";
      return InstrumentationSpan2;
    })(InstrumentationSpan || {});
    var NextServerSpan = /* @__PURE__ */ (function(NextServerSpan2) {
      NextServerSpan2["getRequestHandler"] = "NextServer.getRequestHandler";
      NextServerSpan2["getRequestHandlerWithMetadata"] = "NextServer.getRequestHandlerWithMetadata";
      NextServerSpan2["getServer"] = "NextServer.getServer";
      NextServerSpan2["getServerRequestHandler"] = "NextServer.getServerRequestHandler";
      NextServerSpan2["createServer"] = "createServer.createServer";
      return NextServerSpan2;
    })(NextServerSpan || {});
    var NextNodeServerSpan = /* @__PURE__ */ (function(NextNodeServerSpan2) {
      NextNodeServerSpan2["compression"] = "NextNodeServer.compression";
      NextNodeServerSpan2["getBuildId"] = "NextNodeServer.getBuildId";
      NextNodeServerSpan2["createComponentTree"] = "NextNodeServer.createComponentTree";
      NextNodeServerSpan2["clientComponentLoading"] = "NextNodeServer.clientComponentLoading";
      NextNodeServerSpan2["getLayoutOrPageModule"] = "NextNodeServer.getLayoutOrPageModule";
      NextNodeServerSpan2["generateStaticRoutes"] = "NextNodeServer.generateStaticRoutes";
      NextNodeServerSpan2["generateFsStaticRoutes"] = "NextNodeServer.generateFsStaticRoutes";
      NextNodeServerSpan2["generatePublicRoutes"] = "NextNodeServer.generatePublicRoutes";
      NextNodeServerSpan2["generateImageRoutes"] = "NextNodeServer.generateImageRoutes.route";
      NextNodeServerSpan2["sendRenderResult"] = "NextNodeServer.sendRenderResult";
      NextNodeServerSpan2["proxyRequest"] = "NextNodeServer.proxyRequest";
      NextNodeServerSpan2["runApi"] = "NextNodeServer.runApi";
      NextNodeServerSpan2["render"] = "NextNodeServer.render";
      NextNodeServerSpan2["renderHTML"] = "NextNodeServer.renderHTML";
      NextNodeServerSpan2["imageOptimizer"] = "NextNodeServer.imageOptimizer";
      NextNodeServerSpan2["getPagePath"] = "NextNodeServer.getPagePath";
      NextNodeServerSpan2["getRoutesManifest"] = "NextNodeServer.getRoutesManifest";
      NextNodeServerSpan2["findPageComponents"] = "NextNodeServer.findPageComponents";
      NextNodeServerSpan2["getFontManifest"] = "NextNodeServer.getFontManifest";
      NextNodeServerSpan2["getServerComponentManifest"] = "NextNodeServer.getServerComponentManifest";
      NextNodeServerSpan2["getRequestHandler"] = "NextNodeServer.getRequestHandler";
      NextNodeServerSpan2["renderToHTML"] = "NextNodeServer.renderToHTML";
      NextNodeServerSpan2["renderError"] = "NextNodeServer.renderError";
      NextNodeServerSpan2["renderErrorToHTML"] = "NextNodeServer.renderErrorToHTML";
      NextNodeServerSpan2["render404"] = "NextNodeServer.render404";
      NextNodeServerSpan2["startResponse"] = "NextNodeServer.startResponse";
      NextNodeServerSpan2["route"] = "route";
      NextNodeServerSpan2["onProxyReq"] = "onProxyReq";
      NextNodeServerSpan2["apiResolver"] = "apiResolver";
      NextNodeServerSpan2["internalFetch"] = "internalFetch";
      return NextNodeServerSpan2;
    })(NextNodeServerSpan || {});
    var StartServerSpan = /* @__PURE__ */ (function(StartServerSpan2) {
      StartServerSpan2["startServer"] = "startServer.startServer";
      return StartServerSpan2;
    })(StartServerSpan || {});
    var RenderSpan = /* @__PURE__ */ (function(RenderSpan2) {
      RenderSpan2["getServerSideProps"] = "Render.getServerSideProps";
      RenderSpan2["getStaticProps"] = "Render.getStaticProps";
      RenderSpan2["renderToString"] = "Render.renderToString";
      RenderSpan2["renderDocument"] = "Render.renderDocument";
      RenderSpan2["createBodyResult"] = "Render.createBodyResult";
      return RenderSpan2;
    })(RenderSpan || {});
    var AppRenderSpan = /* @__PURE__ */ (function(AppRenderSpan2) {
      AppRenderSpan2["renderToString"] = "AppRender.renderToString";
      AppRenderSpan2["renderToReadableStream"] = "AppRender.renderToReadableStream";
      AppRenderSpan2["getBodyResult"] = "AppRender.getBodyResult";
      AppRenderSpan2["fetch"] = "AppRender.fetch";
      AppRenderSpan2["waitShellReady"] = "AppRender.waitShellReady";
      AppRenderSpan2["renderToNodeFizzStream"] = "AppRender.renderToNodeFizzStream";
      AppRenderSpan2["instantInsights"] = "AppRender.instantInsights";
      AppRenderSpan2["instantInsightsPrepareValidation"] = "AppRender.instantInsights.prepareValidation";
      AppRenderSpan2["instantInsightsRunValidation"] = "AppRender.instantInsights.runValidation";
      return AppRenderSpan2;
    })(AppRenderSpan || {});
    var DevBundlerServiceSpan = /* @__PURE__ */ (function(DevBundlerServiceSpan2) {
      DevBundlerServiceSpan2["ensurePage"] = "DevBundlerService.ensurePage";
      return DevBundlerServiceSpan2;
    })(DevBundlerServiceSpan || {});
    var RouterSpan = /* @__PURE__ */ (function(RouterSpan2) {
      RouterSpan2["executeRoute"] = "Router.executeRoute";
      return RouterSpan2;
    })(RouterSpan || {});
    var NodeSpan = /* @__PURE__ */ (function(NodeSpan2) {
      NodeSpan2["runHandler"] = "Node.runHandler";
      return NodeSpan2;
    })(NodeSpan || {});
    var AppRouteRouteHandlersSpan = /* @__PURE__ */ (function(AppRouteRouteHandlersSpan2) {
      AppRouteRouteHandlersSpan2["runHandler"] = "AppRouteRouteHandlers.runHandler";
      return AppRouteRouteHandlersSpan2;
    })(AppRouteRouteHandlersSpan || {});
    var AppRouteRouteModuleSpan = /* @__PURE__ */ (function(AppRouteRouteModuleSpan2) {
      AppRouteRouteModuleSpan2["loadUserland"] = "AppRouteRouteModule.loadUserland";
      return AppRouteRouteModuleSpan2;
    })(AppRouteRouteModuleSpan || {});
    var RouteModuleSpan = /* @__PURE__ */ (function(RouteModuleSpan2) {
      RouteModuleSpan2["prepare"] = "RouteModule.prepare";
      RouteModuleSpan2["loadManifests"] = "RouteModule.loadManifests";
      return RouteModuleSpan2;
    })(RouteModuleSpan || {});
    var ResolveMetadataSpan = /* @__PURE__ */ (function(ResolveMetadataSpan2) {
      ResolveMetadataSpan2["generateMetadata"] = "ResolveMetadata.generateMetadata";
      ResolveMetadataSpan2["generateViewport"] = "ResolveMetadata.generateViewport";
      return ResolveMetadataSpan2;
    })(ResolveMetadataSpan || {});
    var MiddlewareSpan = /* @__PURE__ */ (function(MiddlewareSpan2) {
      MiddlewareSpan2["execute"] = "Middleware.execute";
      return MiddlewareSpan2;
    })(MiddlewareSpan || {});
    var NextSpan = /* @__PURE__ */ (function(NextSpan2) {
      NextSpan2["request"] = "Next.request";
      return NextSpan2;
    })(NextSpan || {});
    var NextVanillaSpanAllowlist = /* @__PURE__ */ new Set([
      "Middleware.execute",
      "Next.request",
      "BaseServer.handleRequest",
      "Render.getServerSideProps",
      "Render.getStaticProps",
      "AppRender.fetch",
      "AppRender.getBodyResult",
      "LoadComponents.loadRouteModule",
      "Render.renderDocument",
      "Node.runHandler",
      "AppRouteRouteHandlers.runHandler",
      "AppRouteRouteModule.loadUserland",
      "RouteModule.prepare",
      "Instrumentation.loadModule",
      "Instrumentation.register",
      "ResolveMetadata.generateMetadata",
      "ResolveMetadata.generateViewport",
      "NextNodeServer.createComponentTree",
      "NextNodeServer.findPageComponents",
      "NextNodeServer.getLayoutOrPageModule",
      "NextNodeServer.startResponse",
      "NextNodeServer.clientComponentLoading"
    ]);
    var LogSpanAllowList = /* @__PURE__ */ new Set([
      "NextNodeServer.findPageComponents",
      "NextNodeServer.createComponentTree",
      "NextNodeServer.clientComponentLoading"
    ]);
  }
});

// .open-next/middleware/node_modules/next/dist/shared/lib/is-thenable.js
var require_is_thenable = __commonJS({
  ".open-next/middleware/node_modules/next/dist/shared/lib/is-thenable.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    Object.defineProperty(exports, "isThenable", {
      enumerable: true,
      get: function() {
        return isThenable;
      }
    });
    function isThenable(promise) {
      return promise !== null && typeof promise === "object" && "then" in promise && typeof promise.then === "function";
    }
  }
});

// .open-next/middleware/node_modules/next/dist/server/lib/trace/tracer.js
var require_tracer = __commonJS({
  ".open-next/middleware/node_modules/next/dist/server/lib/trace/tracer.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    function _export(target, all) {
      for (var name in all) Object.defineProperty(target, name, {
        enumerable: true,
        get: all[name]
      });
    }
    _export(exports, {
      BubbledError: function() {
        return BubbledError;
      },
      SpanKind: function() {
        return SpanKind;
      },
      SpanStatusCode: function() {
        return SpanStatusCode;
      },
      getTracer: function() {
        return getTracer;
      },
      isBubbledError: function() {
        return isBubbledError;
      },
      recordSpanError: function() {
        return recordSpanError;
      }
    });
    var _constants = require_constants2();
    var _isthenable = require_is_thenable();
    var NEXT_OTEL_PERFORMANCE_PREFIX = process.env.NEXT_OTEL_PERFORMANCE_PREFIX;
    var LOCAL_SPAN_RECORDER_KEY = /* @__PURE__ */ Symbol.for("@next/local-span-recorder");
    var api;
    function getLocalSpanRecorder() {
      if (process.env.__NEXT_DEV_SERVER) {
        return globalThis[LOCAL_SPAN_RECORDER_KEY];
      } else {
        return void 0;
      }
    }
    if (true) {
      api = require_api();
    } else {
      try {
        api = null;
      } catch (err) {
        api = null;
      }
    }
    var { context, propagation, trace, SpanStatusCode, SpanKind, ROOT_CONTEXT } = api;
    var BubbledError = class extends Error {
      constructor(bubble, result) {
        super(), this.bubble = bubble, this.result = result;
      }
    };
    function isBubbledError(error2) {
      if (typeof error2 !== "object" || error2 === null) return false;
      return error2 instanceof BubbledError;
    }
    var recordSpanError = (span, error2) => {
      if (isBubbledError(error2) && error2.bubble) {
        span.setAttribute("next.bubble", true);
      } else {
        if (error2) {
          span.recordException(error2);
          span.setAttribute("error.type", error2.name);
        }
        span.setStatus({
          code: SpanStatusCode.ERROR,
          message: error2 == null ? void 0 : error2.message
        });
      }
    };
    var closeSpanWithError = (span, error2, endTime) => {
      recordSpanError(span, error2);
      span.end(endTime);
    };
    var rootSpanAttributesStore = /* @__PURE__ */ new Map();
    var rootSpanIdKey = api.createContextKey("next.rootSpanId");
    var lastSpanId = 0;
    var getSpanId = () => lastSpanId++;
    var clientTraceDataSetter = {
      set(carrier, key, value) {
        carrier.push({
          key,
          value
        });
      }
    };
    var NextTracerImpl = class {
      /**
      * Returns an instance to the trace with configured name.
      * Since wrap / trace can be defined in any place prior to actual trace subscriber initialization,
      * This should be lazily evaluated.
      */
      getTracerInstance() {
        return trace.getTracer("next.js", "16.4.6");
      }
      isOpenTelemetryEnabled() {
        var _tracerProvider_getDelegate_constructor, _tracerProvider_getDelegate;
        const activeSpan = trace.getSpan(context.active());
        if (activeSpan == null ? void 0 : activeSpan.isRecording()) {
          return true;
        }
        const tracerProvider = trace.getTracerProvider();
        if (!("getDelegate" in tracerProvider)) {
          return true;
        }
        return (tracerProvider.getDelegate == null ? void 0 : (_tracerProvider_getDelegate = tracerProvider.getDelegate.call(tracerProvider)) == null ? void 0 : (_tracerProvider_getDelegate_constructor = _tracerProvider_getDelegate.constructor) == null ? void 0 : _tracerProvider_getDelegate_constructor.name) !== "NoopTracerProvider";
      }
      getContext() {
        return context;
      }
      getTracePropagationData() {
        const activeContext = context.active();
        const entries = [];
        propagation.inject(activeContext, entries, clientTraceDataSetter);
        return entries;
      }
      getTraceContextHeaders() {
        const activeContext = context.active();
        if (!trace.getSpanContext(activeContext) || !this.isOpenTelemetryEnabled()) {
          return void 0;
        }
        const carrier = {};
        propagation.inject(activeContext, carrier);
        const { traceparent, tracestate } = carrier;
        if (!traceparent) {
          return void 0;
        }
        return {
          traceparent,
          tracestate
        };
      }
      hasActiveSpanContext() {
        const spanContext = trace.getSpanContext(context.active());
        return Boolean(spanContext && trace.isSpanContextValid(spanContext));
      }
      getActiveScopeSpan() {
        const localSpanRecorder = getLocalSpanRecorder();
        const activeLocalSpan = localSpanRecorder == null ? void 0 : localSpanRecorder.getActiveLocalSpan();
        if (activeLocalSpan && (localSpanRecorder == null ? void 0 : localSpanRecorder.isOpenTelemetryIsolatedSpan(activeLocalSpan))) {
          return activeLocalSpan;
        }
        const activeSpan = trace.getSpan(context.active());
        if (activeSpan || !process.env.__NEXT_DEV_SERVER) {
          return activeSpan;
        }
        return activeLocalSpan;
      }
      withPropagatedContext(carrier, fn, getter, force = false) {
        const activeContext = context.active();
        if (!NEXT_OTEL_PERFORMANCE_PREFIX && !this.isOpenTelemetryEnabled() && !trace.getSpanContext(activeContext)) {
          return fn();
        }
        if (force) {
          const remoteContext2 = propagation.extract(ROOT_CONTEXT, carrier, getter);
          if (trace.getSpanContext(remoteContext2)) {
            return context.with(remoteContext2, fn);
          }
          const mergedContext = propagation.extract(activeContext, carrier, getter);
          return context.with(mergedContext, fn);
        }
        if (trace.getSpanContext(activeContext)) {
          return fn();
        }
        const remoteContext = propagation.extract(activeContext, carrier, getter);
        return context.with(remoteContext, fn);
      }
      trace(...args) {
        const [type, fnOrOptions, fnOrEmpty] = args;
        const tracingEnabled = Boolean(NEXT_OTEL_PERFORMANCE_PREFIX) || this.isOpenTelemetryEnabled();
        const localSpanRecorder = getLocalSpanRecorder();
        const localSpanRecordingEnabled = (localSpanRecorder == null ? void 0 : localSpanRecorder.isLocalSpanRecordingEnabled()) ?? false;
        if (!tracingEnabled && !localSpanRecordingEnabled) {
          return typeof fnOrOptions === "function" ? fnOrOptions() : fnOrEmpty();
        }
        const { fn, options } = typeof fnOrOptions === "function" ? {
          fn: fnOrOptions,
          options: {}
        } : {
          fn: fnOrEmpty,
          options: {
            ...fnOrOptions
          }
        };
        const spanName = options.spanName ?? type;
        const parentSpan = options.parentSpan ?? this.getActiveScopeSpan();
        const isolatedParentSpan = parentSpan && (localSpanRecorder == null ? void 0 : localSpanRecorder.isOpenTelemetryIsolatedSpan(parentSpan)) ? parentSpan : void 0;
        const shouldDelegateSpan = !isolatedParentSpan && (_constants.NextVanillaSpanAllowlist.has(type) || process.env.NEXT_OTEL_VERBOSE === "1");
        const shouldTraceSpan = shouldDelegateSpan || ((localSpanRecorder == null ? void 0 : localSpanRecorder.isRequestInsightsEnabled()) ?? false);
        if (!shouldTraceSpan || options.hideSpan) {
          return fn();
        }
        let spanContext = isolatedParentSpan ? context.active() : this.getSpanContext(parentSpan);
        if (!spanContext) {
          spanContext = (context == null ? void 0 : context.active()) ?? ROOT_CONTEXT;
        }
        const existingRootSpanId = spanContext.getValue(rootSpanIdKey);
        const isRootSpan = typeof existingRootSpanId !== "number" || !rootSpanAttributesStore.has(existingRootSpanId);
        const spanId = getSpanId();
        options.attributes = {
          "next.span_category": "nextjs",
          "next.span_name": spanName,
          "next.span_type": type,
          ...options.attributes
        };
        return context.with(spanContext.setValue(rootSpanIdKey, spanId), () => this.runWithActiveSpan(spanName, options, spanContext, tracingEnabled && shouldDelegateSpan, localSpanRecordingEnabled, isolatedParentSpan, (span) => {
          let startTime;
          if (NEXT_OTEL_PERFORMANCE_PREFIX && type && _constants.LogSpanAllowList.has(type)) {
            startTime = "performance" in globalThis && "measure" in performance ? globalThis.performance.now() : void 0;
          }
          let cleanedUp = false;
          const onCleanup = () => {
            if (cleanedUp) return;
            cleanedUp = true;
            rootSpanAttributesStore.delete(spanId);
            if (startTime) {
              performance.measure(`${NEXT_OTEL_PERFORMANCE_PREFIX}:next-${(type.split(".").pop() || "").replace(/[A-Z]/g, (match2) => "-" + match2.toLowerCase())}`, {
                start: startTime,
                end: performance.now()
              });
            }
          };
          if (isRootSpan) {
            rootSpanAttributesStore.set(spanId, new Map(Object.entries(options.attributes ?? {})));
          }
          if (fn.length > 1) {
            try {
              return fn(span, (err) => {
                if (err) {
                  closeSpanWithError(span, err, options.endTime);
                } else {
                  span.end(options.endTime);
                }
              });
            } catch (err) {
              closeSpanWithError(span, err, options.endTime);
              throw err;
            } finally {
              onCleanup();
            }
          }
          try {
            const result = fn(span);
            if ((0, _isthenable.isThenable)(result)) {
              return result.then((res) => {
                span.end(options.endTime);
                return res;
              }).catch((err) => {
                closeSpanWithError(span, err, options.endTime);
                throw err;
              }).finally(onCleanup);
            } else {
              span.end(options.endTime);
              onCleanup();
            }
            return result;
          } catch (err) {
            closeSpanWithError(span, err, options.endTime);
            onCleanup();
            throw err;
          }
        }));
      }
      runWithActiveSpan(spanName, options, parentContext, tracingEnabled, localSpanRecordingEnabled, isolatedParentSpan, fn) {
        if (tracingEnabled) {
          return this.getTracerInstance().startActiveSpan(spanName, options, (span2) => fn(localSpanRecordingEnabled ? this.createLocalRecordingSpan(spanName, options, parentContext, span2, isolatedParentSpan) : span2));
        }
        const span = this.createLocalRecordingSpan(spanName, options, parentContext, void 0, isolatedParentSpan);
        const localSpanRecorder = getLocalSpanRecorder();
        return localSpanRecorder.withLocalSpan(span, () => localSpanRecorder.isOpenTelemetryIsolatedSpan(span) ? fn(span) : context.with(trace.setSpan(context.active(), span), fn, void 0, span));
      }
      createLocalRecordingSpan(name, options, parentContext, delegateSpan, isolatedParentSpan) {
        const parentSpanContext = (isolatedParentSpan == null ? void 0 : isolatedParentSpan.spanContext()) ?? trace.getSpanContext(parentContext);
        const delegateSpanContext = delegateSpan == null ? void 0 : delegateSpan.spanContext();
        return getLocalSpanRecorder().createLocalSpan({
          name,
          attributes: options.attributes,
          links: options.links,
          startTime: options.startTime,
          delegateSpan,
          traceId: (delegateSpanContext == null ? void 0 : delegateSpanContext.traceId) ?? (parentSpanContext == null ? void 0 : parentSpanContext.traceId),
          spanId: delegateSpanContext == null ? void 0 : delegateSpanContext.spanId,
          parentSpanId: parentSpanContext == null ? void 0 : parentSpanContext.spanId,
          isolateOpenTelemetry: isolatedParentSpan !== void 0
        });
      }
      wrap(...args) {
        const tracer = this;
        const [name, options, fn] = args.length === 3 ? args : [
          args[0],
          {},
          args[1]
        ];
        if (!_constants.NextVanillaSpanAllowlist.has(name) && process.env.NEXT_OTEL_VERBOSE !== "1" && !process.env.__NEXT_DEV_SERVER) {
          return fn;
        }
        return function() {
          let optionsObj = options;
          if (typeof optionsObj === "function" && typeof fn === "function") {
            optionsObj = optionsObj.apply(this, arguments);
          }
          const lastArgId = arguments.length - 1;
          const cb = arguments[lastArgId];
          if (typeof cb === "function") {
            const scopeBoundCb = tracer.getContext().bind(context.active(), cb);
            return tracer.trace(name, optionsObj, (_span, done) => {
              arguments[lastArgId] = function(err) {
                done == null ? void 0 : done(err);
                return scopeBoundCb.apply(this, arguments);
              };
              return fn.apply(this, arguments);
            });
          } else {
            return tracer.trace(name, optionsObj, () => fn.apply(this, arguments));
          }
        };
      }
      startSpan(...args) {
        const [type, passedOptions] = args;
        const options = passedOptions ? {
          ...passedOptions,
          attributes: {
            "next.span_category": "nextjs",
            ...passedOptions.attributes
          }
        } : {
          attributes: {
            "next.span_category": "nextjs"
          }
        };
        const localSpanRecorder = getLocalSpanRecorder();
        const parentSpan = options.parentSpan ?? this.getActiveScopeSpan();
        const isolatedParentSpan = parentSpan && (localSpanRecorder == null ? void 0 : localSpanRecorder.isOpenTelemetryIsolatedSpan(parentSpan)) ? parentSpan : void 0;
        const parentContext = (isolatedParentSpan ? void 0 : this.getSpanContext(parentSpan)) ?? context.active();
        const localSpanRecordingEnabled = (localSpanRecorder == null ? void 0 : localSpanRecorder.isLocalSpanRecordingEnabled()) ?? false;
        if (!localSpanRecordingEnabled) {
          return this.getTracerInstance().startSpan(type, options, parentContext);
        }
        const delegateSpan = !isolatedParentSpan && this.isOpenTelemetryEnabled() ? this.getTracerInstance().startSpan(type, options, parentContext) : void 0;
        return this.createLocalRecordingSpan(type, options, parentContext, delegateSpan, isolatedParentSpan);
      }
      getSpanContext(parentSpan) {
        const spanContext = parentSpan ? trace.setSpan(context.active(), parentSpan) : void 0;
        return spanContext;
      }
      getRootSpanAttributes() {
        const spanId = context.active().getValue(rootSpanIdKey);
        return rootSpanAttributesStore.get(spanId);
      }
      setRootSpanAttribute(key, value) {
        const spanId = context.active().getValue(rootSpanIdKey);
        const attributes = rootSpanAttributesStore.get(spanId);
        if (attributes && !attributes.has(key)) {
          attributes.set(key, value);
        }
        if (process.env.__NEXT_DEV_SERVER) {
          var _getLocalSpanRecorder;
          const localSpan = (_getLocalSpanRecorder = getLocalSpanRecorder()) == null ? void 0 : _getLocalSpanRecorder.getActiveLocalSpan();
          if (localSpan) {
            localSpan.setAttribute(key, value);
          }
        }
      }
      withSpan(span, fn) {
        const recorder = getLocalSpanRecorder();
        if (recorder == null ? void 0 : recorder.isLocalRecordingSpan(span)) {
          return recorder.withLocalSpan(span, () => recorder.isOpenTelemetryIsolatedSpan(span) ? fn() : context.with(trace.setSpan(context.active(), span), fn));
        }
        return context.with(trace.setSpan(context.active(), span), fn);
      }
    };
    var getTracer = (() => {
      const tracer = new NextTracerImpl();
      return () => tracer;
    })();
  }
});

// .open-next/middleware/node_modules/next/dist/server/lib/router-utils/instrumentation-globals.external.js
var require_instrumentation_globals_external = __commonJS({
  ".open-next/middleware/node_modules/next/dist/server/lib/router-utils/instrumentation-globals.external.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    function _export(target, all) {
      for (var name in all) Object.defineProperty(target, name, {
        enumerable: true,
        get: all[name]
      });
    }
    _export(exports, {
      ensureInstrumentationRegistered: function() {
        return ensureInstrumentationRegistered;
      },
      ensureInstrumentationRegisteredWithDeferredSpans: function() {
        return ensureInstrumentationRegisteredWithDeferredSpans;
      },
      getInstrumentationModule: function() {
        return getInstrumentationModule;
      },
      instrumentationOnRequestError: function() {
        return instrumentationOnRequestError;
      }
    });
    var _nodepath = /* @__PURE__ */ _interop_require_default(require_node_path());
    var _iserror = /* @__PURE__ */ _interop_require_default(require_is_error());
    var _constants = require_constants();
    var _interopdefault = require_interop_default();
    var _instrumentationnodeextensions = require_instrumentation_node_extensions();
    var _tracer = require_tracer();
    var _constants1 = require_constants2();
    function _interop_require_default(obj) {
      return obj && obj.__esModule ? obj : {
        default: obj
      };
    }
    var cachedInstrumentationModule;
    var instrumentationModuleLoadTiming;
    function getInstrumentationTimestamp() {
      return performance.timeOrigin + performance.now();
    }
    function traceBackdatedInstrumentationSpan({ type, spanName, timing: { startTime, endTime, error: error2 } }) {
      (0, _tracer.getTracer)().trace(type, {
        spanName,
        startTime,
        endTime
      }, error2 === void 0 ? () => void 0 : (span) => {
        span == null ? void 0 : span.recordException(error2);
        if ((0, _iserror.default)(error2)) {
          span == null ? void 0 : span.setAttribute("error.type", error2.name);
        }
        span == null ? void 0 : span.setStatus({
          code: _tracer.SpanStatusCode.ERROR,
          message: (0, _iserror.default)(error2) ? error2.message : void 0
        });
      });
    }
    function takeInstrumentationModuleLoadSpan() {
      if (!instrumentationModuleLoadTiming) return void 0;
      const timing = instrumentationModuleLoadTiming;
      instrumentationModuleLoadTiming = void 0;
      return {
        type: _constants1.InstrumentationSpan.loadModule,
        spanName: "load instrumentation module",
        timing
      };
    }
    function traceInstrumentationModuleLoad() {
      const span = takeInstrumentationModuleLoadSpan();
      if (span) {
        traceBackdatedInstrumentationSpan(span);
      }
    }
    async function getInstrumentationModule(projectDir, distDir) {
      if (cachedInstrumentationModule) {
        return cachedInstrumentationModule;
      }
      const startTime = getInstrumentationTimestamp();
      let error2;
      try {
        cachedInstrumentationModule = null;
        return cachedInstrumentationModule;
      } catch (err) {
        if ((0, _iserror.default)(err) && err.code !== "ENOENT" && err.code !== "MODULE_NOT_FOUND" && err.code !== "ERR_MODULE_NOT_FOUND") {
          error2 = err;
          throw err;
        }
      } finally {
        instrumentationModuleLoadTiming ??= {
          startTime,
          endTime: getInstrumentationTimestamp(),
          error: error2
        };
      }
    }
    var instrumentationModulePromise = null;
    async function registerInstrumentation(projectDir, distDir, deferredSpans) {
      if (process.env.NEXT_PHASE === "phase-production-build") {
        return;
      }
      if (!instrumentationModulePromise) {
        instrumentationModulePromise = getInstrumentationModule(projectDir, distDir);
      }
      let instrumentation;
      try {
        instrumentation = await instrumentationModulePromise;
      } catch (err) {
        traceInstrumentationModuleLoad();
        throw err;
      }
      if (instrumentation == null ? void 0 : instrumentation.register) {
        const startTime = getInstrumentationTimestamp();
        let error2;
        let registered = false;
        try {
          await instrumentation.register();
          (0, _instrumentationnodeextensions.afterRegistration)();
          registered = true;
        } catch (err) {
          error2 = err;
          err.message = `An error occurred while loading instrumentation hook: ${err.message}`;
          throw err;
        } finally {
          const endTime = getInstrumentationTimestamp();
          const spans = [
            takeInstrumentationModuleLoadSpan(),
            {
              type: _constants1.InstrumentationSpan.register,
              spanName: "register instrumentation",
              timing: {
                startTime,
                endTime,
                error: error2
              }
            }
          ].filter((span) => span !== void 0);
          if (deferredSpans && registered) {
            deferredSpans.push(...spans);
          } else {
            spans.forEach(traceBackdatedInstrumentationSpan);
          }
        }
      } else {
        const span = takeInstrumentationModuleLoadSpan();
        if (span) {
          if (deferredSpans) {
            deferredSpans.push(span);
          } else {
            traceBackdatedInstrumentationSpan(span);
          }
        }
      }
    }
    async function instrumentationOnRequestError(projectDir, distDir, ...args) {
      const instrumentation = await getInstrumentationModule(projectDir, distDir);
      try {
        var _instrumentation_onRequestError;
        await (instrumentation == null ? void 0 : (_instrumentation_onRequestError = instrumentation.onRequestError) == null ? void 0 : _instrumentation_onRequestError.call(instrumentation, ...args));
      } catch (err) {
        console.error("Error in instrumentation.onRequestError:", err);
      }
    }
    var registerInstrumentationPromise = null;
    function ensureInstrumentationRegistered(projectDir, distDir) {
      if (!registerInstrumentationPromise) {
        registerInstrumentationPromise = registerInstrumentation(projectDir, distDir);
      }
      return registerInstrumentationPromise;
    }
    async function ensureInstrumentationRegisteredWithDeferredSpans(projectDir, distDir) {
      if (registerInstrumentationPromise) {
        await registerInstrumentationPromise;
        return void 0;
      }
      const deferredSpans = [];
      registerInstrumentationPromise = registerInstrumentation(projectDir, distDir, deferredSpans);
      await registerInstrumentationPromise;
      if (deferredSpans.length === 0) {
        return void 0;
      }
      return () => {
        deferredSpans.splice(0).forEach(traceBackdatedInstrumentationSpan);
      };
    }
  }
});

// node-builtins:node:async_hooks
import * as mod4 from "node:async_hooks";
var require_node_async_hooks = __commonJS({
  "node-builtins:node:async_hooks"(exports, module) {
    module.exports = mod4.default ?? mod4;
  }
});

// .open-next/middleware/.next/server/chunks/[root-of-the-server]__0elcznlsxdz56._.js
var require_root_of_the_server_0elcznlsxdz56 = __commonJS({
  ".open-next/middleware/.next/server/chunks/[root-of-the-server]__0elcznlsxdz56._.js"(exports, module) {
    "use strict";
    module.exports = [21025, (e, t, r) => {
      t.exports = e.x("next/dist/build/adapter/setup-node-env.external.js", () => require_setup_node_env_external());
    }, 96476, (e, t, r) => {
      t.exports = e.x("next/dist/server/lib/incremental-cache/memory-cache.external.js", () => require_memory_cache_external());
    }, 55292, (e, t, r) => {
      t.exports = e.x("next/dist/server/lib/incremental-cache/shared-cache-controls.external.js", () => require_shared_cache_controls_external());
    }, 51187, (e, t, r) => {
      t.exports = e.x("next/dist/server/lib/incremental-cache/tags-manifest.external.js", () => require_tags_manifest_external());
    }, 94533, (e, t, r) => {
      t.exports = e.x("next/dist/server/lib/router-utils/instrumentation-globals.external.js", () => require_instrumentation_globals_external());
    }, 78500, (e, t, r) => {
      t.exports = e.x("node:async_hooks", () => require_node_async_hooks());
    }, 50227, (e, t, r) => {
      t.exports = e.x("node:path", () => require_node_path());
    }, 9933, (e, t, r) => {
      "use strict";
      let n;
      Object.defineProperty(r, "__esModule", { value: true }), r.parseCookie = h, r.parse = h, r.stringifyCookie = function(e2, t2) {
        let r2 = t2?.encode || encodeURIComponent, n2 = [];
        for (let t3 of Object.keys(e2)) {
          let a2 = e2[t3];
          if (void 0 === a2) continue;
          if (!s.test(t3)) throw TypeError(`cookie name is invalid: ${t3}`);
          let o2 = r2(a2);
          if (!i.test(o2)) throw TypeError(`cookie val is invalid: ${a2}`);
          n2.push(`${t3}=${o2}`);
        }
        return n2.join("; ");
      }, r.stringifySetCookie = d, r.serialize = d, r.parseSetCookie = function(e2, t2) {
        let r2 = t2?.decode || m, n2 = e2.length, s2 = p(e2, 0, n2), i2 = f(e2, 0, s2), a2 = -1 === i2 ? { name: "", value: r2(g(e2, 0, s2)) } : { name: g(e2, 0, i2), value: r2(g(e2, i2 + 1, s2)) }, o2 = s2 + 1;
        for (; o2 < n2; ) {
          let t3 = p(e2, o2, n2), r3 = f(e2, o2, t3), s3 = -1 === r3 ? g(e2, o2, t3) : g(e2, o2, r3), i3 = -1 === r3 ? void 0 : g(e2, r3 + 1, t3);
          switch (s3.toLowerCase()) {
            case "httponly":
              a2.httpOnly = true;
              break;
            case "secure":
              a2.secure = true;
              break;
            case "partitioned":
              a2.partitioned = true;
              break;
            case "domain":
              a2.domain = i3;
              break;
            case "path":
              a2.path = i3;
              break;
            case "max-age":
              i3 && l.test(i3) && (a2.maxAge = Number(i3));
              break;
            case "expires":
              if (!i3) break;
              let c2 = new Date(i3);
              Number.isFinite(c2.valueOf()) && (a2.expires = c2);
              break;
            case "priority":
              if (!i3) break;
              let u2 = i3.toLowerCase();
              ("low" === u2 || "medium" === u2 || "high" === u2) && (a2.priority = u2);
              break;
            case "samesite":
              if (!i3) break;
              let h2 = i3.toLowerCase();
              ("lax" === h2 || "strict" === h2 || "none" === h2) && (a2.sameSite = h2);
          }
          o2 = t3 + 1;
        }
        return a2;
      }, r.stringifySetCookie = d, r.serialize = d;
      let s = /^[\u0021-\u003A\u003C\u003E-\u007E]+$/, i = /^[\u0021-\u003A\u003C-\u007E]*$/, a = /^([.]?[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)([.][a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/i, o = /^[\u0020-\u003A\u003D-\u007E]*$/, l = /^-?\d+$/, c = Object.prototype.toString, u = ((n = function() {
      }).prototype = /* @__PURE__ */ Object.create(null), n);
      function h(e2, t2) {
        let r2 = new u(), n2 = e2.length;
        if (n2 < 2) return r2;
        let s2 = t2?.decode || m, i2 = 0;
        do {
          let t3 = f(e2, i2, n2);
          if (-1 === t3) break;
          let a2 = p(e2, i2, n2);
          if (t3 > a2) {
            i2 = e2.lastIndexOf(";", t3 - 1) + 1;
            continue;
          }
          let o2 = g(e2, i2, t3);
          void 0 === r2[o2] && (r2[o2] = s2(g(e2, t3 + 1, a2))), i2 = a2 + 1;
        } while (i2 < n2);
        return r2;
      }
      function d(e2, t2, r2) {
        let n2 = "object" == typeof e2 ? e2 : { ...r2, name: e2, value: String(t2) }, l2 = ("object" == typeof t2 ? t2 : r2)?.encode || encodeURIComponent;
        if (!s.test(n2.name)) throw TypeError(`argument name is invalid: ${n2.name}`);
        let u2 = n2.value ? l2(n2.value) : "";
        if (!i.test(u2)) throw TypeError(`argument val is invalid: ${n2.value}`);
        let h2 = n2.name + "=" + u2;
        if (void 0 !== n2.maxAge) {
          if (!Number.isInteger(n2.maxAge)) throw TypeError(`option maxAge is invalid: ${n2.maxAge}`);
          h2 += "; Max-Age=" + n2.maxAge;
        }
        if (n2.domain) {
          if (!a.test(n2.domain)) throw TypeError(`option domain is invalid: ${n2.domain}`);
          h2 += "; Domain=" + n2.domain;
        }
        if (n2.path) {
          if (!o.test(n2.path)) throw TypeError(`option path is invalid: ${n2.path}`);
          h2 += "; Path=" + n2.path;
        }
        if (n2.expires) {
          var d2;
          if (d2 = n2.expires, "[object Date]" !== c.call(d2) || !Number.isFinite(n2.expires.valueOf())) throw TypeError(`option expires is invalid: ${n2.expires}`);
          h2 += "; Expires=" + n2.expires.toUTCString();
        }
        if (n2.httpOnly && (h2 += "; HttpOnly"), n2.secure && (h2 += "; Secure"), n2.partitioned && (h2 += "; Partitioned"), n2.priority) switch ("string" == typeof n2.priority ? n2.priority.toLowerCase() : void 0) {
          case "low":
            h2 += "; Priority=Low";
            break;
          case "medium":
            h2 += "; Priority=Medium";
            break;
          case "high":
            h2 += "; Priority=High";
            break;
          default:
            throw TypeError(`option priority is invalid: ${n2.priority}`);
        }
        if (n2.sameSite) switch ("string" == typeof n2.sameSite ? n2.sameSite.toLowerCase() : n2.sameSite) {
          case true:
          case "strict":
            h2 += "; SameSite=Strict";
            break;
          case "lax":
            h2 += "; SameSite=Lax";
            break;
          case "none":
            h2 += "; SameSite=None";
            break;
          default:
            throw TypeError(`option sameSite is invalid: ${n2.sameSite}`);
        }
        return h2;
      }
      function p(e2, t2, r2) {
        let n2 = e2.indexOf(";", t2);
        return -1 === n2 ? r2 : n2;
      }
      function f(e2, t2, r2) {
        let n2 = e2.indexOf("=", t2);
        return n2 < r2 ? n2 : -1;
      }
      function g(e2, t2, r2) {
        let n2 = t2, s2 = r2;
        do {
          let t3 = e2.charCodeAt(n2);
          if (32 !== t3 && 9 !== t3) break;
        } while (++n2 < s2);
        for (; s2 > n2; ) {
          let t3 = e2.charCodeAt(s2 - 1);
          if (32 !== t3 && 9 !== t3) break;
          s2--;
        }
        return e2.slice(n2, s2);
      }
      function m(e2) {
        if (-1 === e2.indexOf("%")) return e2;
        try {
          return decodeURIComponent(e2);
        } catch (t2) {
          return e2;
        }
      }
    }, 77753, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true });
      var n = { DynamicServerError: function() {
        return a;
      }, isDynamicServerError: function() {
        return o;
      } };
      for (var s in n) Object.defineProperty(r, s, { enumerable: true, get: n[s] });
      let i = "DYNAMIC_SERVER_USAGE";
      class a extends Error {
        constructor(e2) {
          super(`Dynamic server usage: ${e2}`), this.description = e2, this.digest = i;
        }
      }
      function o(e2) {
        return "object" == typeof e2 && null !== e2 && "digest" in e2 && "string" == typeof e2.digest && e2.digest === i;
      }
      ("function" == typeof r.default || "object" == typeof r.default && null !== r.default) && void 0 === r.default.__esModule && (Object.defineProperty(r.default, "__esModule", { value: true }), Object.assign(r.default, r), t.exports = r.default);
    }, 80773, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true });
      var n = { StaticGenBailoutError: function() {
        return a;
      }, isStaticGenBailoutError: function() {
        return o;
      } };
      for (var s in n) Object.defineProperty(r, s, { enumerable: true, get: n[s] });
      let i = "NEXT_STATIC_GEN_BAILOUT";
      class a extends Error {
        constructor(...e2) {
          super(...e2), this.code = i;
        }
      }
      function o(e2) {
        return "object" == typeof e2 && null !== e2 && "code" in e2 && e2.code === i;
      }
      ("function" == typeof r.default || "object" == typeof r.default && null !== r.default) && void 0 === r.default.__esModule && (Object.defineProperty(r.default, "__esModule", { value: true }), Object.assign(r.default, r), t.exports = r.default);
    }, 9254, (e, t, r) => {
      "use strict";
      var n = Object.defineProperty, s = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, a = Object.prototype.hasOwnProperty, o = {}, l = { RequestCookies: () => g, ResponseCookies: () => m, parseCookie: () => h, parseSetCookie: () => d, stringifyCookie: () => u };
      for (var c in l) n(o, c, { get: l[c], enumerable: true });
      function u(e2) {
        var t2;
        let r2 = ["path" in e2 && e2.path && `Path=${e2.path}`, "expires" in e2 && (e2.expires || 0 === e2.expires) && `Expires=${("number" == typeof e2.expires ? new Date(e2.expires) : e2.expires).toUTCString()}`, "maxAge" in e2 && "number" == typeof e2.maxAge && `Max-Age=${e2.maxAge}`, "domain" in e2 && e2.domain && `Domain=${e2.domain}`, "secure" in e2 && e2.secure && "Secure", "httpOnly" in e2 && e2.httpOnly && "HttpOnly", "sameSite" in e2 && e2.sameSite && `SameSite=${e2.sameSite}`, "partitioned" in e2 && e2.partitioned && "Partitioned", "priority" in e2 && e2.priority && `Priority=${e2.priority}`].filter(Boolean), n2 = `${e2.name}=${encodeURIComponent(null != (t2 = e2.value) ? t2 : "")}`;
        return 0 === r2.length ? n2 : `${n2}; ${r2.join("; ")}`;
      }
      function h(e2) {
        let t2 = /* @__PURE__ */ new Map();
        for (let r2 of e2.split(/; */)) {
          if (!r2) continue;
          let e3 = r2.indexOf("=");
          if (-1 === e3) {
            t2.set(r2, "true");
            continue;
          }
          let [n2, s2] = [r2.slice(0, e3), r2.slice(e3 + 1)];
          try {
            t2.set(n2, decodeURIComponent(null != s2 ? s2 : "true"));
          } catch {
          }
        }
        return t2;
      }
      function d(e2) {
        if (!e2) return;
        let [[t2, r2], ...n2] = h(e2), { domain: s2, expires: i2, httponly: a2, maxage: o2, path: l2, samesite: c2, secure: u2, partitioned: d2, priority: g2 } = Object.fromEntries(n2.map(([e3, t3]) => [e3.toLowerCase().replace(/-/g, ""), t3]));
        {
          var m2, y, b = { name: t2, value: decodeURIComponent(r2), domain: s2, ...i2 && { expires: new Date(i2) }, ...a2 && { httpOnly: true }, ..."string" == typeof o2 && { maxAge: Number(o2) }, path: l2, ...c2 && { sameSite: p.includes(m2 = (m2 = c2).toLowerCase()) ? m2 : void 0 }, ...u2 && { secure: true }, ...g2 && { priority: f.includes(y = (y = g2).toLowerCase()) ? y : void 0 }, ...d2 && { partitioned: true } };
          let e3 = {};
          for (let t3 in b) b[t3] && (e3[t3] = b[t3]);
          return e3;
        }
      }
      t.exports = ((e2, t2, r2) => {
        if (t2 && "object" == typeof t2 || "function" == typeof t2) for (let o2 of i(t2)) a.call(e2, o2) || void 0 === o2 || n(e2, o2, { get: () => t2[o2], enumerable: !(r2 = s(t2, o2)) || r2.enumerable });
        return e2;
      })(n({}, "__esModule", { value: true }), o);
      var p = ["strict", "lax", "none"], f = ["low", "medium", "high"], g = class {
        constructor(e2) {
          this._parsed = /* @__PURE__ */ new Map(), this._headers = e2;
          let t2 = e2.get("cookie");
          if (t2) for (let [e3, r2] of h(t2)) this._parsed.set(e3, { name: e3, value: r2 });
        }
        [Symbol.iterator]() {
          return this._parsed[Symbol.iterator]();
        }
        get size() {
          return this._parsed.size;
        }
        get(...e2) {
          let t2 = "string" == typeof e2[0] ? e2[0] : e2[0].name;
          return this._parsed.get(t2);
        }
        getAll(...e2) {
          var t2;
          let r2 = Array.from(this._parsed);
          if (!e2.length) return r2.map(([e3, t3]) => t3);
          let n2 = "string" == typeof e2[0] ? e2[0] : null == (t2 = e2[0]) ? void 0 : t2.name;
          return r2.filter(([e3]) => e3 === n2).map(([e3, t3]) => t3);
        }
        has(e2) {
          return this._parsed.has(e2);
        }
        set(...e2) {
          let [t2, r2] = 1 === e2.length ? [e2[0].name, e2[0].value] : e2, n2 = this._parsed;
          return n2.set(t2, { name: t2, value: r2 }), this._headers.set("cookie", Array.from(n2).map(([e3, t3]) => u(t3)).join("; ")), this;
        }
        delete(e2) {
          let t2 = this._parsed, r2 = Array.isArray(e2) ? e2.map((e3) => t2.delete(e3)) : t2.delete(e2);
          return this._headers.set("cookie", Array.from(t2).map(([e3, t3]) => u(t3)).join("; ")), r2;
        }
        clear() {
          return this.delete(Array.from(this._parsed.keys())), this;
        }
        [/* @__PURE__ */ Symbol.for("edge-runtime.inspect.custom")]() {
          return `RequestCookies ${JSON.stringify(Object.fromEntries(this._parsed))}`;
        }
        toString() {
          return [...this._parsed.values()].map((e2) => `${e2.name}=${encodeURIComponent(e2.value)}`).join("; ");
        }
      }, m = class {
        constructor(e2) {
          var t2, r2, n2;
          this._parsed = /* @__PURE__ */ new Map(), this._headers = e2;
          let s2 = null != (n2 = null != (r2 = null == (t2 = e2.getSetCookie) ? void 0 : t2.call(e2)) ? r2 : e2.get("set-cookie")) ? n2 : [];
          for (let e3 of Array.isArray(s2) ? s2 : (function(e4) {
            if (!e4) return [];
            var t3, r3, n3, s3, i2, a2 = [], o2 = 0;
            function l2() {
              for (; o2 < e4.length && /\s/.test(e4.charAt(o2)); ) o2 += 1;
              return o2 < e4.length;
            }
            for (; o2 < e4.length; ) {
              for (t3 = o2, i2 = false; l2(); ) if ("," === (r3 = e4.charAt(o2))) {
                for (n3 = o2, o2 += 1, l2(), s3 = o2; o2 < e4.length && "=" !== (r3 = e4.charAt(o2)) && ";" !== r3 && "," !== r3; ) o2 += 1;
                o2 < e4.length && "=" === e4.charAt(o2) ? (i2 = true, o2 = s3, a2.push(e4.substring(t3, n3)), t3 = o2) : o2 = n3 + 1;
              } else o2 += 1;
              (!i2 || o2 >= e4.length) && a2.push(e4.substring(t3, e4.length));
            }
            return a2;
          })(s2)) {
            let t3 = d(e3);
            t3 && this._parsed.set(t3.name, t3);
          }
        }
        get(...e2) {
          let t2 = "string" == typeof e2[0] ? e2[0] : e2[0].name;
          return this._parsed.get(t2);
        }
        getAll(...e2) {
          var t2;
          let r2 = Array.from(this._parsed.values());
          if (!e2.length) return r2;
          let n2 = "string" == typeof e2[0] ? e2[0] : null == (t2 = e2[0]) ? void 0 : t2.name;
          return r2.filter((e3) => e3.name === n2);
        }
        has(e2) {
          return this._parsed.has(e2);
        }
        set(...e2) {
          let [t2, r2, n2] = 1 === e2.length ? [e2[0].name, e2[0].value, e2[0]] : e2, s2 = this._parsed;
          return s2.set(t2, (function(e3 = { name: "", value: "" }) {
            return "number" == typeof e3.expires && (e3.expires = new Date(e3.expires)), e3.maxAge && (e3.expires = new Date(Date.now() + 1e3 * e3.maxAge)), (null === e3.path || void 0 === e3.path) && (e3.path = "/"), e3;
          })({ name: t2, value: r2, ...n2 })), (function(e3, t3) {
            for (let [, r3] of (t3.delete("set-cookie"), e3)) {
              let e4 = u(r3);
              t3.append("set-cookie", e4);
            }
          })(s2, this._headers), this;
        }
        delete(...e2) {
          let [t2, r2] = "string" == typeof e2[0] ? [e2[0]] : [e2[0].name, e2[0]];
          return this.set({ ...r2, name: t2, value: "", expires: /* @__PURE__ */ new Date(0) });
        }
        [/* @__PURE__ */ Symbol.for("edge-runtime.inspect.custom")]() {
          return `ResponseCookies ${JSON.stringify(Object.fromEntries(this._parsed))}`;
        }
        toString() {
          return [...this._parsed.values()].map(u).join("; ");
        }
      };
    }, 31387, (e, t, r) => {
      (() => {
        "use strict";
        let r2, n, s, i, a;
        var o, l, c, u, h, d, p, f, g, m, y, b, v, w, _, S, E = { 912: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.ContextAPI = void 0;
          let n2 = r3(108), s2 = r3(221), i2 = r3(44), a2 = "context", o2 = new n2.NoopContextManager();
          t2.ContextAPI = class e3 {
            static getInstance() {
              return this._instance || (this._instance = new e3()), this._instance;
            }
            setGlobalContextManager(e4) {
              return (0, s2.registerGlobal)(a2, e4, i2.DiagAPI.instance());
            }
            active() {
              return this._getContextManager().active();
            }
            with(e4, t3, r4, ...n3) {
              return this._getContextManager().with(e4, t3, r4, ...n3);
            }
            bind(e4, t3) {
              return this._getContextManager().bind(e4, t3);
            }
            _getContextManager() {
              return (0, s2.getGlobal)(a2) || o2;
            }
            disable() {
              this._getContextManager().disable(), (0, s2.unregisterGlobal)(a2, i2.DiagAPI.instance());
            }
          };
        }, 44: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.DiagAPI = void 0;
          let n2 = r3(757), s2 = r3(412), i2 = r3(711), a2 = r3(221);
          t2.DiagAPI = class e3 {
            constructor() {
              function e4(e5) {
                return function(...t4) {
                  let r4 = (0, a2.getGlobal)("diag");
                  if (r4) return r4[e5](...t4);
                };
              }
              let t3 = this;
              t3.setLogger = (e5, r4 = { logLevel: i2.DiagLogLevel.INFO }) => {
                var n3, o2, l2;
                if (e5 === t3) {
                  let e6 = Error("Cannot use diag as the logger for itself. Please use a DiagLogger implementation like ConsoleDiagLogger or a custom implementation");
                  return t3.error(null != (n3 = e6.stack) ? n3 : e6.message), false;
                }
                "number" == typeof r4 && (r4 = { logLevel: r4 });
                let c2 = (0, a2.getGlobal)("diag"), u2 = (0, s2.createLogLevelDiagLogger)(null != (o2 = r4.logLevel) ? o2 : i2.DiagLogLevel.INFO, e5);
                if (c2 && !r4.suppressOverrideMessage) {
                  let e6 = null != (l2 = Error().stack) ? l2 : "<failed to generate stacktrace>";
                  c2.warn(`Current logger will be overwritten from ${e6}`), u2.warn(`Current logger will overwrite one already registered from ${e6}`);
                }
                return (0, a2.registerGlobal)("diag", u2, t3, true);
              }, t3.disable = () => {
                (0, a2.unregisterGlobal)("diag", t3);
              }, t3.createComponentLogger = (e5) => new n2.DiagComponentLogger(e5), t3.verbose = e4("verbose"), t3.debug = e4("debug"), t3.info = e4("info"), t3.warn = e4("warn"), t3.error = e4("error");
            }
            static instance() {
              return this._instance || (this._instance = new e3()), this._instance;
            }
          };
        }, 262: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.MetricsAPI = void 0;
          let n2 = r3(586), s2 = r3(221), i2 = r3(44), a2 = "metrics";
          t2.MetricsAPI = class e3 {
            static getInstance() {
              return this._instance || (this._instance = new e3()), this._instance;
            }
            setGlobalMeterProvider(e4) {
              return (0, s2.registerGlobal)(a2, e4, i2.DiagAPI.instance());
            }
            getMeterProvider() {
              return (0, s2.getGlobal)(a2) || n2.NOOP_METER_PROVIDER;
            }
            getMeter(e4, t3, r4) {
              return this.getMeterProvider().getMeter(e4, t3, r4);
            }
            disable() {
              (0, s2.unregisterGlobal)(a2, i2.DiagAPI.instance());
            }
          };
        }, 25: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.PropagationAPI = void 0;
          let n2 = r3(221), s2 = r3(19), i2 = r3(92), a2 = r3(398), o2 = r3(504), l2 = r3(44), c2 = "propagation", u2 = new s2.NoopTextMapPropagator();
          t2.PropagationAPI = class e3 {
            constructor() {
              this.createBaggage = o2.createBaggage, this.getBaggage = a2.getBaggage, this.getActiveBaggage = a2.getActiveBaggage, this.setBaggage = a2.setBaggage, this.deleteBaggage = a2.deleteBaggage;
            }
            static getInstance() {
              return this._instance || (this._instance = new e3()), this._instance;
            }
            setGlobalPropagator(e4) {
              return (0, n2.registerGlobal)(c2, e4, l2.DiagAPI.instance());
            }
            inject(e4, t3, r4 = i2.defaultTextMapSetter) {
              return this._getGlobalPropagator().inject(e4, t3, r4);
            }
            extract(e4, t3, r4 = i2.defaultTextMapGetter) {
              return this._getGlobalPropagator().extract(e4, t3, r4);
            }
            fields() {
              return this._getGlobalPropagator().fields();
            }
            disable() {
              (0, n2.unregisterGlobal)(c2, l2.DiagAPI.instance());
            }
            _getGlobalPropagator() {
              return (0, n2.getGlobal)(c2) || u2;
            }
          };
        }, 397: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.TraceAPI = void 0;
          let n2 = r3(221), s2 = r3(498), i2 = r3(477), a2 = r3(793), o2 = r3(44), l2 = "trace";
          t2.TraceAPI = class e3 {
            constructor() {
              this._proxyTracerProvider = new s2.ProxyTracerProvider(), this.wrapSpanContext = i2.wrapSpanContext, this.isSpanContextValid = i2.isSpanContextValid, this.deleteSpan = a2.deleteSpan, this.getSpan = a2.getSpan, this.getActiveSpan = a2.getActiveSpan, this.getSpanContext = a2.getSpanContext, this.setSpan = a2.setSpan, this.setSpanContext = a2.setSpanContext;
            }
            static getInstance() {
              return this._instance || (this._instance = new e3()), this._instance;
            }
            setGlobalTracerProvider(e4) {
              let t3 = (0, n2.registerGlobal)(l2, this._proxyTracerProvider, o2.DiagAPI.instance());
              return t3 && this._proxyTracerProvider.setDelegate(e4), t3;
            }
            getTracerProvider() {
              return (0, n2.getGlobal)(l2) || this._proxyTracerProvider;
            }
            getTracer(e4, t3) {
              return this.getTracerProvider().getTracer(e4, t3);
            }
            disable() {
              (0, n2.unregisterGlobal)(l2, o2.DiagAPI.instance()), this._proxyTracerProvider = new s2.ProxyTracerProvider();
            }
          };
        }, 398: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.deleteBaggage = t2.setBaggage = t2.getActiveBaggage = t2.getBaggage = void 0;
          let n2 = r3(912), s2 = (0, r3(23).createContextKey)("OpenTelemetry Baggage Key");
          function i2(e3) {
            return e3.getValue(s2) || void 0;
          }
          t2.getBaggage = i2, t2.getActiveBaggage = function() {
            return i2(n2.ContextAPI.getInstance().active());
          }, t2.setBaggage = function(e3, t3) {
            return e3.setValue(s2, t3);
          }, t2.deleteBaggage = function(e3) {
            return e3.deleteValue(s2);
          };
        }, 152: (e2, t2) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.BaggageImpl = void 0, t2.BaggageImpl = class e3 {
            constructor(e4) {
              this._entries = e4 ? new Map(e4) : /* @__PURE__ */ new Map();
            }
            getEntry(e4) {
              let t3 = this._entries.get(e4);
              if (t3) return Object.assign({}, t3);
            }
            getAllEntries() {
              return Array.from(this._entries.entries()).map(([e4, t3]) => [e4, t3]);
            }
            setEntry(t3, r3) {
              let n2 = new e3(this._entries);
              return n2._entries.set(t3, r3), n2;
            }
            removeEntry(t3) {
              let r3 = new e3(this._entries);
              return r3._entries.delete(t3), r3;
            }
            removeEntries(...t3) {
              let r3 = new e3(this._entries);
              for (let e4 of t3) r3._entries.delete(e4);
              return r3;
            }
            clear() {
              return new e3();
            }
          };
        }, 647: (e2, t2) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.baggageEntryMetadataSymbol = void 0, t2.baggageEntryMetadataSymbol = /* @__PURE__ */ Symbol("BaggageEntryMetadata");
        }, 504: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.baggageEntryMetadataFromString = t2.createBaggage = void 0;
          let n2 = r3(44), s2 = r3(152), i2 = r3(647), a2 = n2.DiagAPI.instance();
          t2.createBaggage = function(e3 = {}) {
            return new s2.BaggageImpl(new Map(Object.entries(e3)));
          }, t2.baggageEntryMetadataFromString = function(e3) {
            return "string" != typeof e3 && (a2.error(`Cannot create baggage metadata from unknown type: ${typeof e3}`), e3 = ""), { __TYPE__: i2.baggageEntryMetadataSymbol, toString: () => e3 };
          };
        }, 778: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.context = void 0, t2.context = r3(912).ContextAPI.getInstance();
        }, 108: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.NoopContextManager = void 0;
          let n2 = r3(23);
          t2.NoopContextManager = class {
            active() {
              return n2.ROOT_CONTEXT;
            }
            with(e3, t3, r4, ...n3) {
              return t3.call(r4, ...n3);
            }
            bind(e3, t3) {
              return t3;
            }
            enable() {
              return this;
            }
            disable() {
              return this;
            }
          };
        }, 23: (e2, t2) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.ROOT_CONTEXT = t2.createContextKey = void 0, t2.createContextKey = function(e3) {
            return Symbol.for(e3);
          }, t2.ROOT_CONTEXT = new class e3 {
            constructor(t3) {
              let r3 = this;
              r3._currentContext = t3 ? new Map(t3) : /* @__PURE__ */ new Map(), r3.getValue = (e4) => r3._currentContext.get(e4), r3.setValue = (t4, n2) => {
                let s2 = new e3(r3._currentContext);
                return s2._currentContext.set(t4, n2), s2;
              }, r3.deleteValue = (t4) => {
                let n2 = new e3(r3._currentContext);
                return n2._currentContext.delete(t4), n2;
              };
            }
          }();
        }, 304: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.diag = void 0, t2.diag = r3(44).DiagAPI.instance();
        }, 757: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.DiagComponentLogger = void 0;
          let n2 = r3(221);
          function s2(e3, t3, r4) {
            let s3 = (0, n2.getGlobal)("diag");
            if (s3) return r4.unshift(t3), s3[e3](...r4);
          }
          t2.DiagComponentLogger = class {
            constructor(e3) {
              this._namespace = e3.namespace || "DiagComponentLogger";
            }
            debug(...e3) {
              return s2("debug", this._namespace, e3);
            }
            error(...e3) {
              return s2("error", this._namespace, e3);
            }
            info(...e3) {
              return s2("info", this._namespace, e3);
            }
            warn(...e3) {
              return s2("warn", this._namespace, e3);
            }
            verbose(...e3) {
              return s2("verbose", this._namespace, e3);
            }
          };
        }, 83: (e2, t2) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.DiagConsoleLogger = void 0;
          let r3 = [{ n: "error", c: "error" }, { n: "warn", c: "warn" }, { n: "info", c: "info" }, { n: "debug", c: "debug" }, { n: "verbose", c: "trace" }];
          t2.DiagConsoleLogger = class {
            constructor() {
              for (let e3 = 0; e3 < r3.length; e3++) this[r3[e3].n] = /* @__PURE__ */ (function(e4) {
                return function(...t3) {
                  if (console) {
                    let r4 = console[e4];
                    if ("function" != typeof r4 && (r4 = console.log), "function" == typeof r4) return r4.apply(console, t3);
                  }
                };
              })(r3[e3].c);
            }
          };
        }, 412: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.createLogLevelDiagLogger = void 0;
          let n2 = r3(711);
          t2.createLogLevelDiagLogger = function(e3, t3) {
            function r4(r5, n3) {
              let s2 = t3[r5];
              return "function" == typeof s2 && e3 >= n3 ? s2.bind(t3) : function() {
              };
            }
            return e3 < n2.DiagLogLevel.NONE ? e3 = n2.DiagLogLevel.NONE : e3 > n2.DiagLogLevel.ALL && (e3 = n2.DiagLogLevel.ALL), t3 = t3 || {}, { error: r4("error", n2.DiagLogLevel.ERROR), warn: r4("warn", n2.DiagLogLevel.WARN), info: r4("info", n2.DiagLogLevel.INFO), debug: r4("debug", n2.DiagLogLevel.DEBUG), verbose: r4("verbose", n2.DiagLogLevel.VERBOSE) };
          };
        }, 711: (e2, t2) => {
          var r3;
          Object.defineProperty(t2, "__esModule", { value: true }), t2.DiagLogLevel = void 0, (r3 = t2.DiagLogLevel || (t2.DiagLogLevel = {}))[r3.NONE = 0] = "NONE", r3[r3.ERROR = 30] = "ERROR", r3[r3.WARN = 50] = "WARN", r3[r3.INFO = 60] = "INFO", r3[r3.DEBUG = 70] = "DEBUG", r3[r3.VERBOSE = 80] = "VERBOSE", r3[r3.ALL = 9999] = "ALL";
        }, 221: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.unregisterGlobal = t2.getGlobal = t2.registerGlobal = void 0;
          let n2 = r3(678), s2 = r3(652), i2 = r3(662), a2 = s2.VERSION.split(".")[0], o2 = /* @__PURE__ */ Symbol.for(`opentelemetry.js.api.${a2}`), l2 = n2._globalThis;
          t2.registerGlobal = function(e3, t3, r4, n3 = false) {
            var i3;
            let a3 = l2[o2] = null != (i3 = l2[o2]) ? i3 : { version: s2.VERSION };
            if (!n3 && a3[e3]) {
              let t4 = Error(`@opentelemetry/api: Attempted duplicate registration of API: ${e3}`);
              return r4.error(t4.stack || t4.message), false;
            }
            if (a3.version !== s2.VERSION) {
              let t4 = Error(`@opentelemetry/api: Registration of version v${a3.version} for ${e3} does not match previously registered API v${s2.VERSION}`);
              return r4.error(t4.stack || t4.message), false;
            }
            return a3[e3] = t3, r4.debug(`@opentelemetry/api: Registered a global for ${e3} v${s2.VERSION}.`), true;
          }, t2.getGlobal = function(e3) {
            var t3, r4;
            let n3 = null == (t3 = l2[o2]) ? void 0 : t3.version;
            if (n3 && (0, i2.isCompatible)(n3)) return null == (r4 = l2[o2]) ? void 0 : r4[e3];
          }, t2.unregisterGlobal = function(e3, t3) {
            t3.debug(`@opentelemetry/api: Unregistering a global for ${e3} v${s2.VERSION}.`);
            let r4 = l2[o2];
            r4 && delete r4[e3];
          };
        }, 662: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.isCompatible = t2._makeCompatibilityCheck = void 0;
          let n2 = r3(652), s2 = /^(\d+)\.(\d+)\.(\d+)(-(.+))?$/;
          function i2(e3) {
            let t3 = /* @__PURE__ */ new Set([e3]), r4 = /* @__PURE__ */ new Set(), n3 = e3.match(s2);
            if (!n3) return () => false;
            let i3 = { major: +n3[1], minor: +n3[2], patch: +n3[3], prerelease: n3[4] };
            if (null != i3.prerelease) return function(t4) {
              return t4 === e3;
            };
            function a2(e4) {
              return r4.add(e4), false;
            }
            return function(e4) {
              if (t3.has(e4)) return true;
              if (r4.has(e4)) return false;
              let n4 = e4.match(s2);
              if (!n4) return a2(e4);
              let o2 = { major: +n4[1], minor: +n4[2], patch: +n4[3], prerelease: n4[4] };
              if (null != o2.prerelease || i3.major !== o2.major) return a2(e4);
              if (0 === i3.major) return i3.minor === o2.minor && i3.patch <= o2.patch ? (t3.add(e4), true) : a2(e4);
              return i3.minor <= o2.minor ? (t3.add(e4), true) : a2(e4);
            };
          }
          t2._makeCompatibilityCheck = i2, t2.isCompatible = i2(n2.VERSION);
        }, 120: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.metrics = void 0, t2.metrics = r3(262).MetricsAPI.getInstance();
        }, 532: (e2, t2) => {
          var r3;
          Object.defineProperty(t2, "__esModule", { value: true }), t2.ValueType = void 0, (r3 = t2.ValueType || (t2.ValueType = {}))[r3.INT = 0] = "INT", r3[r3.DOUBLE = 1] = "DOUBLE";
        }, 440: (e2, t2) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.createNoopMeter = t2.NOOP_OBSERVABLE_UP_DOWN_COUNTER_METRIC = t2.NOOP_OBSERVABLE_GAUGE_METRIC = t2.NOOP_OBSERVABLE_COUNTER_METRIC = t2.NOOP_UP_DOWN_COUNTER_METRIC = t2.NOOP_HISTOGRAM_METRIC = t2.NOOP_COUNTER_METRIC = t2.NOOP_METER = t2.NoopObservableUpDownCounterMetric = t2.NoopObservableGaugeMetric = t2.NoopObservableCounterMetric = t2.NoopObservableMetric = t2.NoopHistogramMetric = t2.NoopUpDownCounterMetric = t2.NoopCounterMetric = t2.NoopMetric = t2.NoopMeter = void 0;
          class r3 {
            createHistogram(e3, r4) {
              return t2.NOOP_HISTOGRAM_METRIC;
            }
            createCounter(e3, r4) {
              return t2.NOOP_COUNTER_METRIC;
            }
            createUpDownCounter(e3, r4) {
              return t2.NOOP_UP_DOWN_COUNTER_METRIC;
            }
            createObservableGauge(e3, r4) {
              return t2.NOOP_OBSERVABLE_GAUGE_METRIC;
            }
            createObservableCounter(e3, r4) {
              return t2.NOOP_OBSERVABLE_COUNTER_METRIC;
            }
            createObservableUpDownCounter(e3, r4) {
              return t2.NOOP_OBSERVABLE_UP_DOWN_COUNTER_METRIC;
            }
            addBatchObservableCallback(e3, t3) {
            }
            removeBatchObservableCallback(e3) {
            }
          }
          t2.NoopMeter = r3;
          class n2 {
          }
          t2.NoopMetric = n2;
          class s2 extends n2 {
            add(e3, t3) {
            }
          }
          t2.NoopCounterMetric = s2;
          class i2 extends n2 {
            add(e3, t3) {
            }
          }
          t2.NoopUpDownCounterMetric = i2;
          class a2 extends n2 {
            record(e3, t3) {
            }
          }
          t2.NoopHistogramMetric = a2;
          class o2 {
            addCallback(e3) {
            }
            removeCallback(e3) {
            }
          }
          t2.NoopObservableMetric = o2;
          class l2 extends o2 {
          }
          t2.NoopObservableCounterMetric = l2;
          class c2 extends o2 {
          }
          t2.NoopObservableGaugeMetric = c2;
          class u2 extends o2 {
          }
          t2.NoopObservableUpDownCounterMetric = u2, t2.NOOP_METER = new r3(), t2.NOOP_COUNTER_METRIC = new s2(), t2.NOOP_HISTOGRAM_METRIC = new a2(), t2.NOOP_UP_DOWN_COUNTER_METRIC = new i2(), t2.NOOP_OBSERVABLE_COUNTER_METRIC = new l2(), t2.NOOP_OBSERVABLE_GAUGE_METRIC = new c2(), t2.NOOP_OBSERVABLE_UP_DOWN_COUNTER_METRIC = new u2(), t2.createNoopMeter = function() {
            return t2.NOOP_METER;
          };
        }, 586: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.NOOP_METER_PROVIDER = t2.NoopMeterProvider = void 0;
          let n2 = r3(440);
          class s2 {
            getMeter(e3, t3, r4) {
              return n2.NOOP_METER;
            }
          }
          t2.NoopMeterProvider = s2, t2.NOOP_METER_PROVIDER = new s2();
        }, 678: function(e2, t2, r3) {
          var n2 = this && this.__createBinding || (Object.create ? function(e3, t3, r4, n3) {
            void 0 === n3 && (n3 = r4), Object.defineProperty(e3, n3, { enumerable: true, get: function() {
              return t3[r4];
            } });
          } : function(e3, t3, r4, n3) {
            void 0 === n3 && (n3 = r4), e3[n3] = t3[r4];
          }), s2 = this && this.__exportStar || function(e3, t3) {
            for (var r4 in e3) "default" === r4 || Object.prototype.hasOwnProperty.call(t3, r4) || n2(t3, e3, r4);
          };
          Object.defineProperty(t2, "__esModule", { value: true }), s2(r3(59), t2);
        }, 460: (t2, r3) => {
          Object.defineProperty(r3, "__esModule", { value: true }), r3._globalThis = void 0, r3._globalThis = "object" == typeof globalThis ? globalThis : e.g;
        }, 59: function(e2, t2, r3) {
          var n2 = this && this.__createBinding || (Object.create ? function(e3, t3, r4, n3) {
            void 0 === n3 && (n3 = r4), Object.defineProperty(e3, n3, { enumerable: true, get: function() {
              return t3[r4];
            } });
          } : function(e3, t3, r4, n3) {
            void 0 === n3 && (n3 = r4), e3[n3] = t3[r4];
          }), s2 = this && this.__exportStar || function(e3, t3) {
            for (var r4 in e3) "default" === r4 || Object.prototype.hasOwnProperty.call(t3, r4) || n2(t3, e3, r4);
          };
          Object.defineProperty(t2, "__esModule", { value: true }), s2(r3(460), t2);
        }, 27: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.propagation = void 0, t2.propagation = r3(25).PropagationAPI.getInstance();
        }, 19: (e2, t2) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.NoopTextMapPropagator = void 0, t2.NoopTextMapPropagator = class {
            inject(e3, t3) {
            }
            extract(e3, t3) {
              return e3;
            }
            fields() {
              return [];
            }
          };
        }, 92: (e2, t2) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.defaultTextMapSetter = t2.defaultTextMapGetter = void 0, t2.defaultTextMapGetter = { get(e3, t3) {
            if (null != e3) return e3[t3];
          }, keys: (e3) => null == e3 ? [] : Object.keys(e3) }, t2.defaultTextMapSetter = { set(e3, t3, r3) {
            null != e3 && (e3[t3] = r3);
          } };
        }, 816: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.trace = void 0, t2.trace = r3(397).TraceAPI.getInstance();
        }, 374: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.NonRecordingSpan = void 0;
          let n2 = r3(546);
          t2.NonRecordingSpan = class {
            constructor(e3 = n2.INVALID_SPAN_CONTEXT) {
              this._spanContext = e3;
            }
            spanContext() {
              return this._spanContext;
            }
            setAttribute(e3, t3) {
              return this;
            }
            setAttributes(e3) {
              return this;
            }
            addEvent(e3, t3) {
              return this;
            }
            setStatus(e3) {
              return this;
            }
            updateName(e3) {
              return this;
            }
            end(e3) {
            }
            isRecording() {
              return false;
            }
            recordException(e3, t3) {
            }
          };
        }, 637: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.NoopTracer = void 0;
          let n2 = r3(912), s2 = r3(793), i2 = r3(374), a2 = r3(477), o2 = n2.ContextAPI.getInstance();
          t2.NoopTracer = class {
            startSpan(e3, t3, r4 = o2.active()) {
              var n3;
              if (null == t3 ? void 0 : t3.root) return new i2.NonRecordingSpan();
              let l2 = r4 && (0, s2.getSpanContext)(r4);
              return "object" == typeof (n3 = l2) && "string" == typeof n3.spanId && "string" == typeof n3.traceId && "number" == typeof n3.traceFlags && (0, a2.isSpanContextValid)(l2) ? new i2.NonRecordingSpan(l2) : new i2.NonRecordingSpan();
            }
            startActiveSpan(e3, t3, r4, n3) {
              let i3, a3, l2;
              if (arguments.length < 2) return;
              2 == arguments.length ? l2 = t3 : 3 == arguments.length ? (i3 = t3, l2 = r4) : (i3 = t3, a3 = r4, l2 = n3);
              let c2 = null != a3 ? a3 : o2.active(), u2 = this.startSpan(e3, i3, c2), h2 = (0, s2.setSpan)(c2, u2);
              return o2.with(h2, l2, void 0, u2);
            }
          };
        }, 76: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.NoopTracerProvider = void 0;
          let n2 = r3(637);
          t2.NoopTracerProvider = class {
            getTracer(e3, t3, r4) {
              return new n2.NoopTracer();
            }
          };
        }, 779: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.ProxyTracer = void 0;
          let n2 = new (r3(637)).NoopTracer();
          t2.ProxyTracer = class {
            constructor(e3, t3, r4, n3) {
              this._provider = e3, this.name = t3, this.version = r4, this.options = n3;
            }
            startSpan(e3, t3, r4) {
              return this._getTracer().startSpan(e3, t3, r4);
            }
            startActiveSpan(e3, t3, r4, n3) {
              let s2 = this._getTracer();
              return Reflect.apply(s2.startActiveSpan, s2, arguments);
            }
            _getTracer() {
              if (this._delegate) return this._delegate;
              let e3 = this._provider.getDelegateTracer(this.name, this.version, this.options);
              return e3 ? (this._delegate = e3, this._delegate) : n2;
            }
          };
        }, 498: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.ProxyTracerProvider = void 0;
          let n2 = r3(779), s2 = new (r3(76)).NoopTracerProvider();
          t2.ProxyTracerProvider = class {
            getTracer(e3, t3, r4) {
              var s3;
              return null != (s3 = this.getDelegateTracer(e3, t3, r4)) ? s3 : new n2.ProxyTracer(this, e3, t3, r4);
            }
            getDelegate() {
              var e3;
              return null != (e3 = this._delegate) ? e3 : s2;
            }
            setDelegate(e3) {
              this._delegate = e3;
            }
            getDelegateTracer(e3, t3, r4) {
              var n3;
              return null == (n3 = this._delegate) ? void 0 : n3.getTracer(e3, t3, r4);
            }
          };
        }, 312: (e2, t2) => {
          var r3;
          Object.defineProperty(t2, "__esModule", { value: true }), t2.SamplingDecision = void 0, (r3 = t2.SamplingDecision || (t2.SamplingDecision = {}))[r3.NOT_RECORD = 0] = "NOT_RECORD", r3[r3.RECORD = 1] = "RECORD", r3[r3.RECORD_AND_SAMPLED = 2] = "RECORD_AND_SAMPLED";
        }, 793: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.getSpanContext = t2.setSpanContext = t2.deleteSpan = t2.setSpan = t2.getActiveSpan = t2.getSpan = void 0;
          let n2 = r3(23), s2 = r3(374), i2 = r3(912), a2 = (0, n2.createContextKey)("OpenTelemetry Context Key SPAN");
          function o2(e3) {
            return e3.getValue(a2) || void 0;
          }
          function l2(e3, t3) {
            return e3.setValue(a2, t3);
          }
          t2.getSpan = o2, t2.getActiveSpan = function() {
            return o2(i2.ContextAPI.getInstance().active());
          }, t2.setSpan = l2, t2.deleteSpan = function(e3) {
            return e3.deleteValue(a2);
          }, t2.setSpanContext = function(e3, t3) {
            return l2(e3, new s2.NonRecordingSpan(t3));
          }, t2.getSpanContext = function(e3) {
            var t3;
            return null == (t3 = o2(e3)) ? void 0 : t3.spanContext();
          };
        }, 285: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.TraceStateImpl = void 0;
          let n2 = r3(240);
          t2.TraceStateImpl = class e3 {
            constructor(e4) {
              this._internalState = /* @__PURE__ */ new Map(), e4 && this._parse(e4);
            }
            set(e4, t3) {
              let r4 = this._clone();
              return r4._internalState.has(e4) && r4._internalState.delete(e4), r4._internalState.set(e4, t3), r4;
            }
            unset(e4) {
              let t3 = this._clone();
              return t3._internalState.delete(e4), t3;
            }
            get(e4) {
              return this._internalState.get(e4);
            }
            serialize() {
              return this._keys().reduce((e4, t3) => (e4.push(t3 + "=" + this.get(t3)), e4), []).join(",");
            }
            _parse(e4) {
              !(e4.length > 512) && (this._internalState = e4.split(",").reverse().reduce((e5, t3) => {
                let r4 = t3.trim(), s2 = r4.indexOf("=");
                if (-1 !== s2) {
                  let i2 = r4.slice(0, s2), a2 = r4.slice(s2 + 1, t3.length);
                  (0, n2.validateKey)(i2) && (0, n2.validateValue)(a2) && e5.set(i2, a2);
                }
                return e5;
              }, /* @__PURE__ */ new Map()), this._internalState.size > 32 && (this._internalState = new Map(Array.from(this._internalState.entries()).reverse().slice(0, 32))));
            }
            _keys() {
              return Array.from(this._internalState.keys()).reverse();
            }
            _clone() {
              let t3 = new e3();
              return t3._internalState = new Map(this._internalState), t3;
            }
          };
        }, 240: (e2, t2) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.validateValue = t2.validateKey = void 0;
          let r3 = "[_0-9a-z-*/]", n2 = `[a-z]${r3}{0,255}`, s2 = `[a-z0-9]${r3}{0,240}@[a-z]${r3}{0,13}`, i2 = RegExp(`^(?:${n2}|${s2})$`), a2 = /^[ -~]{0,255}[!-~]$/, o2 = /,|=/;
          t2.validateKey = function(e3) {
            return i2.test(e3);
          }, t2.validateValue = function(e3) {
            return a2.test(e3) && !o2.test(e3);
          };
        }, 87: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.createTraceState = void 0;
          let n2 = r3(285);
          t2.createTraceState = function(e3) {
            return new n2.TraceStateImpl(e3);
          };
        }, 546: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.INVALID_SPAN_CONTEXT = t2.INVALID_TRACEID = t2.INVALID_SPANID = void 0;
          let n2 = r3(731);
          t2.INVALID_SPANID = "0000000000000000", t2.INVALID_TRACEID = "00000000000000000000000000000000", t2.INVALID_SPAN_CONTEXT = { traceId: t2.INVALID_TRACEID, spanId: t2.INVALID_SPANID, traceFlags: n2.TraceFlags.NONE };
        }, 613: (e2, t2) => {
          var r3;
          Object.defineProperty(t2, "__esModule", { value: true }), t2.SpanKind = void 0, (r3 = t2.SpanKind || (t2.SpanKind = {}))[r3.INTERNAL = 0] = "INTERNAL", r3[r3.SERVER = 1] = "SERVER", r3[r3.CLIENT = 2] = "CLIENT", r3[r3.PRODUCER = 3] = "PRODUCER", r3[r3.CONSUMER = 4] = "CONSUMER";
        }, 477: (e2, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.wrapSpanContext = t2.isSpanContextValid = t2.isValidSpanId = t2.isValidTraceId = void 0;
          let n2 = r3(546), s2 = r3(374), i2 = /^([0-9a-f]{32})$/i, a2 = /^[0-9a-f]{16}$/i;
          function o2(e3) {
            return i2.test(e3) && e3 !== n2.INVALID_TRACEID;
          }
          function l2(e3) {
            return a2.test(e3) && e3 !== n2.INVALID_SPANID;
          }
          t2.isValidTraceId = o2, t2.isValidSpanId = l2, t2.isSpanContextValid = function(e3) {
            return o2(e3.traceId) && l2(e3.spanId);
          }, t2.wrapSpanContext = function(e3) {
            return new s2.NonRecordingSpan(e3);
          };
        }, 854: (e2, t2) => {
          var r3;
          Object.defineProperty(t2, "__esModule", { value: true }), t2.SpanStatusCode = void 0, (r3 = t2.SpanStatusCode || (t2.SpanStatusCode = {}))[r3.UNSET = 0] = "UNSET", r3[r3.OK = 1] = "OK", r3[r3.ERROR = 2] = "ERROR";
        }, 731: (e2, t2) => {
          var r3;
          Object.defineProperty(t2, "__esModule", { value: true }), t2.TraceFlags = void 0, (r3 = t2.TraceFlags || (t2.TraceFlags = {}))[r3.NONE = 0] = "NONE", r3[r3.SAMPLED = 1] = "SAMPLED";
        }, 652: (e2, t2) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.VERSION = void 0, t2.VERSION = "1.6.0";
        } }, k = {};
        function T(e2) {
          var t2 = k[e2];
          if (void 0 !== t2) return t2.exports;
          var r3 = k[e2] = { exports: {} }, n2 = true;
          try {
            E[e2].call(r3.exports, r3, r3.exports, T), n2 = false;
          } finally {
            n2 && delete k[e2];
          }
          return r3.exports;
        }
        T.ab = "/ROOT/node_modules/next/dist/compiled/@opentelemetry/api/";
        var R = {};
        Object.defineProperty(R, "__esModule", { value: true }), R.trace = R.propagation = R.metrics = R.diag = R.context = R.INVALID_SPAN_CONTEXT = R.INVALID_TRACEID = R.INVALID_SPANID = R.isValidSpanId = R.isValidTraceId = R.isSpanContextValid = R.createTraceState = R.TraceFlags = R.SpanStatusCode = R.SpanKind = R.SamplingDecision = R.ProxyTracerProvider = R.ProxyTracer = R.defaultTextMapSetter = R.defaultTextMapGetter = R.ValueType = R.createNoopMeter = R.DiagLogLevel = R.DiagConsoleLogger = R.ROOT_CONTEXT = R.createContextKey = R.baggageEntryMetadataFromString = void 0, o = T(504), Object.defineProperty(R, "baggageEntryMetadataFromString", { enumerable: true, get: function() {
          return o.baggageEntryMetadataFromString;
        } }), l = T(23), Object.defineProperty(R, "createContextKey", { enumerable: true, get: function() {
          return l.createContextKey;
        } }), Object.defineProperty(R, "ROOT_CONTEXT", { enumerable: true, get: function() {
          return l.ROOT_CONTEXT;
        } }), c = T(83), Object.defineProperty(R, "DiagConsoleLogger", { enumerable: true, get: function() {
          return c.DiagConsoleLogger;
        } }), u = T(711), Object.defineProperty(R, "DiagLogLevel", { enumerable: true, get: function() {
          return u.DiagLogLevel;
        } }), h = T(440), Object.defineProperty(R, "createNoopMeter", { enumerable: true, get: function() {
          return h.createNoopMeter;
        } }), d = T(532), Object.defineProperty(R, "ValueType", { enumerable: true, get: function() {
          return d.ValueType;
        } }), p = T(92), Object.defineProperty(R, "defaultTextMapGetter", { enumerable: true, get: function() {
          return p.defaultTextMapGetter;
        } }), Object.defineProperty(R, "defaultTextMapSetter", { enumerable: true, get: function() {
          return p.defaultTextMapSetter;
        } }), f = T(779), Object.defineProperty(R, "ProxyTracer", { enumerable: true, get: function() {
          return f.ProxyTracer;
        } }), g = T(498), Object.defineProperty(R, "ProxyTracerProvider", { enumerable: true, get: function() {
          return g.ProxyTracerProvider;
        } }), m = T(312), Object.defineProperty(R, "SamplingDecision", { enumerable: true, get: function() {
          return m.SamplingDecision;
        } }), y = T(613), Object.defineProperty(R, "SpanKind", { enumerable: true, get: function() {
          return y.SpanKind;
        } }), b = T(854), Object.defineProperty(R, "SpanStatusCode", { enumerable: true, get: function() {
          return b.SpanStatusCode;
        } }), v = T(731), Object.defineProperty(R, "TraceFlags", { enumerable: true, get: function() {
          return v.TraceFlags;
        } }), w = T(87), Object.defineProperty(R, "createTraceState", { enumerable: true, get: function() {
          return w.createTraceState;
        } }), _ = T(477), Object.defineProperty(R, "isSpanContextValid", { enumerable: true, get: function() {
          return _.isSpanContextValid;
        } }), Object.defineProperty(R, "isValidTraceId", { enumerable: true, get: function() {
          return _.isValidTraceId;
        } }), Object.defineProperty(R, "isValidSpanId", { enumerable: true, get: function() {
          return _.isValidSpanId;
        } }), S = T(546), Object.defineProperty(R, "INVALID_SPANID", { enumerable: true, get: function() {
          return S.INVALID_SPANID;
        } }), Object.defineProperty(R, "INVALID_TRACEID", { enumerable: true, get: function() {
          return S.INVALID_TRACEID;
        } }), Object.defineProperty(R, "INVALID_SPAN_CONTEXT", { enumerable: true, get: function() {
          return S.INVALID_SPAN_CONTEXT;
        } }), r2 = T(778), Object.defineProperty(R, "context", { enumerable: true, get: function() {
          return r2.context;
        } }), n = T(304), Object.defineProperty(R, "diag", { enumerable: true, get: function() {
          return n.diag;
        } }), s = T(120), Object.defineProperty(R, "metrics", { enumerable: true, get: function() {
          return s.metrics;
        } }), i = T(27), Object.defineProperty(R, "propagation", { enumerable: true, get: function() {
          return i.propagation;
        } }), a = T(816), Object.defineProperty(R, "trace", { enumerable: true, get: function() {
          return a.trace;
        } }), R.default = { context: r2.context, diag: n.diag, metrics: s.metrics, propagation: i.propagation, trace: a.trace }, t.exports = R;
      })();
    }, 62712, (e, t, r) => {
      (() => {
        "use strict";
        "u" > typeof __nccwpck_require__ && (__nccwpck_require__.ab = "/ROOT/node_modules/next/dist/compiled/cookie/");
        var e2, r2, n, s, i = {};
        i.parse = function(t2, r3) {
          if ("string" != typeof t2) throw TypeError("argument str must be a string");
          for (var s2 = {}, i2 = t2.split(n), a = (r3 || {}).decode || e2, o = 0; o < i2.length; o++) {
            var l = i2[o], c = l.indexOf("=");
            if (!(c < 0)) {
              var u = l.substr(0, c).trim(), h = l.substr(++c, l.length).trim();
              '"' == h[0] && (h = h.slice(1, -1)), void 0 == s2[u] && (s2[u] = (function(e3, t3) {
                try {
                  return t3(e3);
                } catch (t4) {
                  return e3;
                }
              })(h, a));
            }
          }
          return s2;
        }, i.serialize = function(e3, t2, n2) {
          var i2 = n2 || {}, a = i2.encode || r2;
          if ("function" != typeof a) throw TypeError("option encode is invalid");
          if (!s.test(e3)) throw TypeError("argument name is invalid");
          var o = a(t2);
          if (o && !s.test(o)) throw TypeError("argument val is invalid");
          var l = e3 + "=" + o;
          if (null != i2.maxAge) {
            var c = i2.maxAge - 0;
            if (isNaN(c) || !isFinite(c)) throw TypeError("option maxAge is invalid");
            l += "; Max-Age=" + Math.floor(c);
          }
          if (i2.domain) {
            if (!s.test(i2.domain)) throw TypeError("option domain is invalid");
            l += "; Domain=" + i2.domain;
          }
          if (i2.path) {
            if (!s.test(i2.path)) throw TypeError("option path is invalid");
            l += "; Path=" + i2.path;
          }
          if (i2.expires) {
            if ("function" != typeof i2.expires.toUTCString) throw TypeError("option expires is invalid");
            l += "; Expires=" + i2.expires.toUTCString();
          }
          if (i2.httpOnly && (l += "; HttpOnly"), i2.secure && (l += "; Secure"), i2.sameSite) switch ("string" == typeof i2.sameSite ? i2.sameSite.toLowerCase() : i2.sameSite) {
            case true:
            case "strict":
              l += "; SameSite=Strict";
              break;
            case "lax":
              l += "; SameSite=Lax";
              break;
            case "none":
              l += "; SameSite=None";
              break;
            default:
              throw TypeError("option sameSite is invalid");
          }
          return l;
        }, e2 = decodeURIComponent, r2 = encodeURIComponent, n = /; */, s = /^[\u0009\u0020-\u007e\u0080-\u00ff]+$/, t.exports = i;
      })();
    }, 47413, (e, t, r) => {
      (() => {
        "use strict";
        let e2, r2, n, s, i;
        var a = { 234: (e3) => {
          var t2 = Object.prototype.hasOwnProperty, r3 = "~";
          function n2() {
          }
          function s2(e4, t3, r4) {
            this.fn = e4, this.context = t3, this.once = r4 || false;
          }
          function i2(e4, t3, n3, i3, a3) {
            if ("function" != typeof n3) throw TypeError("The listener must be a function");
            var o3 = new s2(n3, i3 || e4, a3), l2 = r3 ? r3 + t3 : t3;
            return e4._events[l2] ? e4._events[l2].fn ? e4._events[l2] = [e4._events[l2], o3] : e4._events[l2].push(o3) : (e4._events[l2] = o3, e4._eventsCount++), e4;
          }
          function a2(e4, t3) {
            0 == --e4._eventsCount ? e4._events = new n2() : delete e4._events[t3];
          }
          function o2() {
            this._events = new n2(), this._eventsCount = 0;
          }
          Object.create && (n2.prototype = /* @__PURE__ */ Object.create(null), new n2().__proto__ || (r3 = false)), o2.prototype.eventNames = function() {
            var e4, n3, s3 = [];
            if (0 === this._eventsCount) return s3;
            for (n3 in e4 = this._events) t2.call(e4, n3) && s3.push(r3 ? n3.slice(1) : n3);
            return Object.getOwnPropertySymbols ? s3.concat(Object.getOwnPropertySymbols(e4)) : s3;
          }, o2.prototype.listeners = function(e4) {
            var t3 = r3 ? r3 + e4 : e4, n3 = this._events[t3];
            if (!n3) return [];
            if (n3.fn) return [n3.fn];
            for (var s3 = 0, i3 = n3.length, a3 = Array(i3); s3 < i3; s3++) a3[s3] = n3[s3].fn;
            return a3;
          }, o2.prototype.listenerCount = function(e4) {
            var t3 = r3 ? r3 + e4 : e4, n3 = this._events[t3];
            return n3 ? n3.fn ? 1 : n3.length : 0;
          }, o2.prototype.emit = function(e4, t3, n3, s3, i3, a3) {
            var o3 = r3 ? r3 + e4 : e4;
            if (!this._events[o3]) return false;
            var l2, c2, u = this._events[o3], h = arguments.length;
            if (u.fn) {
              switch (u.once && this.removeListener(e4, u.fn, void 0, true), h) {
                case 1:
                  return u.fn.call(u.context), true;
                case 2:
                  return u.fn.call(u.context, t3), true;
                case 3:
                  return u.fn.call(u.context, t3, n3), true;
                case 4:
                  return u.fn.call(u.context, t3, n3, s3), true;
                case 5:
                  return u.fn.call(u.context, t3, n3, s3, i3), true;
                case 6:
                  return u.fn.call(u.context, t3, n3, s3, i3, a3), true;
              }
              for (c2 = 1, l2 = Array(h - 1); c2 < h; c2++) l2[c2 - 1] = arguments[c2];
              u.fn.apply(u.context, l2);
            } else {
              var d, p = u.length;
              for (c2 = 0; c2 < p; c2++) switch (u[c2].once && this.removeListener(e4, u[c2].fn, void 0, true), h) {
                case 1:
                  u[c2].fn.call(u[c2].context);
                  break;
                case 2:
                  u[c2].fn.call(u[c2].context, t3);
                  break;
                case 3:
                  u[c2].fn.call(u[c2].context, t3, n3);
                  break;
                case 4:
                  u[c2].fn.call(u[c2].context, t3, n3, s3);
                  break;
                default:
                  if (!l2) for (d = 1, l2 = Array(h - 1); d < h; d++) l2[d - 1] = arguments[d];
                  u[c2].fn.apply(u[c2].context, l2);
              }
            }
            return true;
          }, o2.prototype.on = function(e4, t3, r4) {
            return i2(this, e4, t3, r4, false);
          }, o2.prototype.once = function(e4, t3, r4) {
            return i2(this, e4, t3, r4, true);
          }, o2.prototype.removeListener = function(e4, t3, n3, s3) {
            var i3 = r3 ? r3 + e4 : e4;
            if (!this._events[i3]) return this;
            if (!t3) return a2(this, i3), this;
            var o3 = this._events[i3];
            if (o3.fn) o3.fn !== t3 || s3 && !o3.once || n3 && o3.context !== n3 || a2(this, i3);
            else {
              for (var l2 = 0, c2 = [], u = o3.length; l2 < u; l2++) (o3[l2].fn !== t3 || s3 && !o3[l2].once || n3 && o3[l2].context !== n3) && c2.push(o3[l2]);
              c2.length ? this._events[i3] = 1 === c2.length ? c2[0] : c2 : a2(this, i3);
            }
            return this;
          }, o2.prototype.removeAllListeners = function(e4) {
            var t3;
            return e4 ? (t3 = r3 ? r3 + e4 : e4, this._events[t3] && a2(this, t3)) : (this._events = new n2(), this._eventsCount = 0), this;
          }, o2.prototype.off = o2.prototype.removeListener, o2.prototype.addListener = o2.prototype.on, o2.prefixed = r3, o2.EventEmitter = o2, e3.exports = o2;
        }, 274: (e3) => {
          e3.exports = (e4, t2) => (t2 = t2 || (() => {
          }), e4.then((e5) => new Promise((e6) => {
            e6(t2());
          }).then(() => e5), (e5) => new Promise((e6) => {
            e6(t2());
          }).then(() => {
            throw e5;
          })));
        }, 294: (e3, t2) => {
          Object.defineProperty(t2, "__esModule", { value: true }), t2.default = function(e4, t3, r3) {
            let n2 = 0, s2 = e4.length;
            for (; s2 > 0; ) {
              let i2 = s2 / 2 | 0, a2 = n2 + i2;
              0 >= r3(e4[a2], t3) ? (n2 = ++a2, s2 -= i2 + 1) : s2 = i2;
            }
            return n2;
          };
        }, 838: (e3, t2, r3) => {
          Object.defineProperty(t2, "__esModule", { value: true });
          let n2 = r3(294);
          t2.default = class {
            constructor() {
              this._queue = [];
            }
            enqueue(e4, t3) {
              let r4 = { priority: (t3 = Object.assign({ priority: 0 }, t3)).priority, run: e4 };
              if (this.size && this._queue[this.size - 1].priority >= t3.priority) return void this._queue.push(r4);
              let s2 = n2.default(this._queue, r4, (e5, t4) => t4.priority - e5.priority);
              this._queue.splice(s2, 0, r4);
            }
            dequeue() {
              let e4 = this._queue.shift();
              return null == e4 ? void 0 : e4.run;
            }
            filter(e4) {
              return this._queue.filter((t3) => t3.priority === e4.priority).map((e5) => e5.run);
            }
            get size() {
              return this._queue.length;
            }
          };
        }, 138: (e3, t2, r3) => {
          let n2 = r3(274);
          class s2 extends Error {
            constructor(e4) {
              super(e4), this.name = "TimeoutError";
            }
          }
          let i2 = (e4, t3, r4) => new Promise((i3, a2) => {
            if ("number" != typeof t3 || t3 < 0) throw TypeError("Expected `milliseconds` to be a positive number");
            if (1 / 0 === t3) return void i3(e4);
            let o2 = setTimeout(() => {
              if ("function" == typeof r4) {
                try {
                  i3(r4());
                } catch (e5) {
                  a2(e5);
                }
                return;
              }
              let n3 = "string" == typeof r4 ? r4 : `Promise timed out after ${t3} milliseconds`, o3 = r4 instanceof Error ? r4 : new s2(n3);
              "function" == typeof e4.cancel && e4.cancel(), a2(o3);
            }, t3);
            n2(e4.then(i3, a2), () => {
              clearTimeout(o2);
            });
          });
          e3.exports = i2, e3.exports.default = i2, e3.exports.TimeoutError = s2;
        } }, o = {};
        function l(e3) {
          var t2 = o[e3];
          if (void 0 !== t2) return t2.exports;
          var r3 = o[e3] = { exports: {} }, n2 = true;
          try {
            a[e3](r3, r3.exports, l), n2 = false;
          } finally {
            n2 && delete o[e3];
          }
          return r3.exports;
        }
        l.ab = "/ROOT/node_modules/next/dist/compiled/p-queue/";
        var c = {};
        Object.defineProperty(c, "__esModule", { value: true }), e2 = l(234), r2 = l(138), n = l(838), s = () => {
        }, i = new r2.TimeoutError(), c.default = class extends e2 {
          constructor(e3) {
            var t2, r3, i2, a2;
            if (super(), this._intervalCount = 0, this._intervalEnd = 0, this._pendingCount = 0, this._resolveEmpty = s, this._resolveIdle = s, !("number" == typeof (e3 = Object.assign({ carryoverConcurrencyCount: false, intervalCap: 1 / 0, interval: 0, concurrency: 1 / 0, autoStart: true, queueClass: n.default }, e3)).intervalCap && e3.intervalCap >= 1)) throw TypeError(`Expected \`intervalCap\` to be a number from 1 and up, got \`${null != (r3 = null == (t2 = e3.intervalCap) ? void 0 : t2.toString()) ? r3 : ""}\` (${typeof e3.intervalCap})`);
            if (void 0 === e3.interval || !(Number.isFinite(e3.interval) && e3.interval >= 0)) throw TypeError(`Expected \`interval\` to be a finite number >= 0, got \`${null != (a2 = null == (i2 = e3.interval) ? void 0 : i2.toString()) ? a2 : ""}\` (${typeof e3.interval})`);
            this._carryoverConcurrencyCount = e3.carryoverConcurrencyCount, this._isIntervalIgnored = 1 / 0 === e3.intervalCap || 0 === e3.interval, this._intervalCap = e3.intervalCap, this._interval = e3.interval, this._queue = new e3.queueClass(), this._queueClass = e3.queueClass, this.concurrency = e3.concurrency, this._timeout = e3.timeout, this._throwOnTimeout = true === e3.throwOnTimeout, this._isPaused = false === e3.autoStart;
          }
          get _doesIntervalAllowAnother() {
            return this._isIntervalIgnored || this._intervalCount < this._intervalCap;
          }
          get _doesConcurrentAllowAnother() {
            return this._pendingCount < this._concurrency;
          }
          _next() {
            this._pendingCount--, this._tryToStartAnother(), this.emit("next");
          }
          _resolvePromises() {
            this._resolveEmpty(), this._resolveEmpty = s, 0 === this._pendingCount && (this._resolveIdle(), this._resolveIdle = s, this.emit("idle"));
          }
          _onResumeInterval() {
            this._onInterval(), this._initializeIntervalIfNeeded(), this._timeoutId = void 0;
          }
          _isIntervalPaused() {
            let e3 = Date.now();
            if (void 0 === this._intervalId) {
              let t2 = this._intervalEnd - e3;
              if (!(t2 < 0)) return void 0 === this._timeoutId && (this._timeoutId = setTimeout(() => {
                this._onResumeInterval();
              }, t2)), true;
              this._intervalCount = this._carryoverConcurrencyCount ? this._pendingCount : 0;
            }
            return false;
          }
          _tryToStartAnother() {
            if (0 === this._queue.size) return this._intervalId && clearInterval(this._intervalId), this._intervalId = void 0, this._resolvePromises(), false;
            if (!this._isPaused) {
              let e3 = !this._isIntervalPaused();
              if (this._doesIntervalAllowAnother && this._doesConcurrentAllowAnother) {
                let t2 = this._queue.dequeue();
                return !!t2 && (this.emit("active"), t2(), e3 && this._initializeIntervalIfNeeded(), true);
              }
            }
            return false;
          }
          _initializeIntervalIfNeeded() {
            this._isIntervalIgnored || void 0 !== this._intervalId || (this._intervalId = setInterval(() => {
              this._onInterval();
            }, this._interval), this._intervalEnd = Date.now() + this._interval);
          }
          _onInterval() {
            0 === this._intervalCount && 0 === this._pendingCount && this._intervalId && (clearInterval(this._intervalId), this._intervalId = void 0), this._intervalCount = this._carryoverConcurrencyCount ? this._pendingCount : 0, this._processQueue();
          }
          _processQueue() {
            for (; this._tryToStartAnother(); ) ;
          }
          get concurrency() {
            return this._concurrency;
          }
          set concurrency(e3) {
            if (!("number" == typeof e3 && e3 >= 1)) throw TypeError(`Expected \`concurrency\` to be a number from 1 and up, got \`${e3}\` (${typeof e3})`);
            this._concurrency = e3, this._processQueue();
          }
          async add(e3, t2 = {}) {
            return new Promise((n2, s2) => {
              let a2 = async () => {
                this._pendingCount++, this._intervalCount++;
                try {
                  let a3 = void 0 === this._timeout && void 0 === t2.timeout ? e3() : r2.default(Promise.resolve(e3()), void 0 === t2.timeout ? this._timeout : t2.timeout, () => {
                    (void 0 === t2.throwOnTimeout ? this._throwOnTimeout : t2.throwOnTimeout) && s2(i);
                  });
                  n2(await a3);
                } catch (e4) {
                  s2(e4);
                }
                this._next();
              };
              this._queue.enqueue(a2, t2), this._tryToStartAnother(), this.emit("add");
            });
          }
          async addAll(e3, t2) {
            return Promise.all(e3.map(async (e4) => this.add(e4, t2)));
          }
          start() {
            return this._isPaused && (this._isPaused = false, this._processQueue()), this;
          }
          pause() {
            this._isPaused = true;
          }
          clear() {
            this._queue = new this._queueClass();
          }
          async onEmpty() {
            if (0 !== this._queue.size) return new Promise((e3) => {
              let t2 = this._resolveEmpty;
              this._resolveEmpty = () => {
                t2(), e3();
              };
            });
          }
          async onIdle() {
            if (0 !== this._pendingCount || 0 !== this._queue.size) return new Promise((e3) => {
              let t2 = this._resolveIdle;
              this._resolveIdle = () => {
                t2(), e3();
              };
            });
          }
          get size() {
            return this._queue.size;
          }
          sizeBy(e3) {
            return this._queue.filter(e3).length;
          }
          get pending() {
            return this._pendingCount;
          }
          get isPaused() {
            return this._isPaused;
          }
          get timeout() {
            return this._timeout;
          }
          set timeout(e3) {
            this._timeout = e3;
          }
        }, t.exports = c;
      })();
    }, 8225, (e, t, r) => {
      (() => {
        "use strict";
        "u" > typeof __nccwpck_require__ && (__nccwpck_require__.ab = "/ROOT/node_modules/next/dist/compiled/path-to-regexp/");
        var e2 = {};
        (() => {
          function t2(e3, t3) {
            void 0 === t3 && (t3 = {});
            for (var r3 = (function(e4) {
              for (var t4 = [], r4 = 0; r4 < e4.length; ) {
                var n3 = e4[r4];
                if ("*" === n3 || "+" === n3 || "?" === n3) {
                  t4.push({ type: "MODIFIER", index: r4, value: e4[r4++] });
                  continue;
                }
                if ("\\" === n3) {
                  t4.push({ type: "ESCAPED_CHAR", index: r4++, value: e4[r4++] });
                  continue;
                }
                if ("{" === n3) {
                  t4.push({ type: "OPEN", index: r4, value: e4[r4++] });
                  continue;
                }
                if ("}" === n3) {
                  t4.push({ type: "CLOSE", index: r4, value: e4[r4++] });
                  continue;
                }
                if (":" === n3) {
                  for (var s2 = "", i3 = r4 + 1; i3 < e4.length; ) {
                    var a3 = e4.charCodeAt(i3);
                    if (a3 >= 48 && a3 <= 57 || a3 >= 65 && a3 <= 90 || a3 >= 97 && a3 <= 122 || 95 === a3) {
                      s2 += e4[i3++];
                      continue;
                    }
                    break;
                  }
                  if (!s2) throw TypeError("Missing parameter name at ".concat(r4));
                  t4.push({ type: "NAME", index: r4, value: s2 }), r4 = i3;
                  continue;
                }
                if ("(" === n3) {
                  var o3 = 1, l2 = "", i3 = r4 + 1;
                  if ("?" === e4[i3]) throw TypeError('Pattern cannot start with "?" at '.concat(i3));
                  for (; i3 < e4.length; ) {
                    if ("\\" === e4[i3]) {
                      l2 += e4[i3++] + e4[i3++];
                      continue;
                    }
                    if (")" === e4[i3]) {
                      if (0 == --o3) {
                        i3++;
                        break;
                      }
                    } else if ("(" === e4[i3] && (o3++, "?" !== e4[i3 + 1])) throw TypeError("Capturing groups are not allowed at ".concat(i3));
                    l2 += e4[i3++];
                  }
                  if (o3) throw TypeError("Unbalanced pattern at ".concat(r4));
                  if (!l2) throw TypeError("Missing pattern at ".concat(r4));
                  t4.push({ type: "PATTERN", index: r4, value: l2 }), r4 = i3;
                  continue;
                }
                t4.push({ type: "CHAR", index: r4, value: e4[r4++] });
              }
              return t4.push({ type: "END", index: r4, value: "" }), t4;
            })(e3), n2 = t3.prefixes, i2 = void 0 === n2 ? "./" : n2, a2 = t3.delimiter, o2 = void 0 === a2 ? "/#?" : a2, l = [], c = 0, u = 0, h = "", d = function(e4) {
              if (u < r3.length && r3[u].type === e4) return r3[u++].value;
            }, p = function(e4) {
              var t4 = d(e4);
              if (void 0 !== t4) return t4;
              var n3 = r3[u], s2 = n3.type, i3 = n3.index;
              throw TypeError("Unexpected ".concat(s2, " at ").concat(i3, ", expected ").concat(e4));
            }, f = function() {
              for (var e4, t4 = ""; e4 = d("CHAR") || d("ESCAPED_CHAR"); ) t4 += e4;
              return t4;
            }, g = function(e4) {
              for (var t4 = 0; t4 < o2.length; t4++) {
                var r4 = o2[t4];
                if (e4.indexOf(r4) > -1) return true;
              }
              return false;
            }, m = function(e4) {
              var t4 = l[l.length - 1], r4 = e4 || (t4 && "string" == typeof t4 ? t4 : "");
              if (t4 && !r4) throw TypeError('Must have text between two parameters, missing text after "'.concat(t4.name, '"'));
              return !r4 || g(r4) ? "[^".concat(s(o2), "]+?") : "(?:(?!".concat(s(r4), ")[^").concat(s(o2), "])+?");
            }; u < r3.length; ) {
              var y = d("CHAR"), b = d("NAME"), v = d("PATTERN");
              if (b || v) {
                var w = y || "";
                -1 === i2.indexOf(w) && (h += w, w = ""), h && (l.push(h), h = ""), l.push({ name: b || c++, prefix: w, suffix: "", pattern: v || m(w), modifier: d("MODIFIER") || "" });
                continue;
              }
              var _ = y || d("ESCAPED_CHAR");
              if (_) {
                h += _;
                continue;
              }
              if (h && (l.push(h), h = ""), d("OPEN")) {
                var w = f(), S = d("NAME") || "", E = d("PATTERN") || "", k = f();
                p("CLOSE"), l.push({ name: S || (E ? c++ : ""), pattern: S && !E ? m(w) : E, prefix: w, suffix: k, modifier: d("MODIFIER") || "" });
                continue;
              }
              p("END");
            }
            return l;
          }
          function r2(e3, t3) {
            void 0 === t3 && (t3 = {});
            var r3 = i(t3), n2 = t3.encode, s2 = void 0 === n2 ? function(e4) {
              return e4;
            } : n2, a2 = t3.validate, o2 = void 0 === a2 || a2, l = e3.map(function(e4) {
              if ("object" == typeof e4) return new RegExp("^(?:".concat(e4.pattern, ")$"), r3);
            });
            return function(t4) {
              for (var r4 = "", n3 = 0; n3 < e3.length; n3++) {
                var i2 = e3[n3];
                if ("string" == typeof i2) {
                  r4 += i2;
                  continue;
                }
                var a3 = t4 ? t4[i2.name] : void 0, c = "?" === i2.modifier || "*" === i2.modifier, u = "*" === i2.modifier || "+" === i2.modifier;
                if (Array.isArray(a3)) {
                  if (!u) throw TypeError('Expected "'.concat(i2.name, '" to not repeat, but got an array'));
                  if (0 === a3.length) {
                    if (c) continue;
                    throw TypeError('Expected "'.concat(i2.name, '" to not be empty'));
                  }
                  for (var h = 0; h < a3.length; h++) {
                    var d = s2(a3[h], i2);
                    if (o2 && !l[n3].test(d)) throw TypeError('Expected all "'.concat(i2.name, '" to match "').concat(i2.pattern, '", but got "').concat(d, '"'));
                    r4 += i2.prefix + d + i2.suffix;
                  }
                  continue;
                }
                if ("string" == typeof a3 || "number" == typeof a3) {
                  var d = s2(String(a3), i2);
                  if (o2 && !l[n3].test(d)) throw TypeError('Expected "'.concat(i2.name, '" to match "').concat(i2.pattern, '", but got "').concat(d, '"'));
                  r4 += i2.prefix + d + i2.suffix;
                  continue;
                }
                if (!c) {
                  var p = u ? "an array" : "a string";
                  throw TypeError('Expected "'.concat(i2.name, '" to be ').concat(p));
                }
              }
              return r4;
            };
          }
          function n(e3, t3, r3) {
            void 0 === r3 && (r3 = {});
            var n2 = r3.decode, s2 = void 0 === n2 ? function(e4) {
              return e4;
            } : n2;
            return function(r4) {
              var n3 = e3.exec(r4);
              if (!n3) return false;
              for (var i2 = n3[0], a2 = n3.index, o2 = /* @__PURE__ */ Object.create(null), l = 1; l < n3.length; l++) !(function(e4) {
                if (void 0 !== n3[e4]) {
                  var r5 = t3[e4 - 1];
                  "*" === r5.modifier || "+" === r5.modifier ? o2[r5.name] = n3[e4].split(r5.prefix + r5.suffix).map(function(e5) {
                    return s2(e5, r5);
                  }) : o2[r5.name] = s2(n3[e4], r5);
                }
              })(l);
              return { path: i2, index: a2, params: o2 };
            };
          }
          function s(e3) {
            return e3.replace(/([.+*?=^!:${}()[\]|/\\])/g, "\\$1");
          }
          function i(e3) {
            return e3 && e3.sensitive ? "" : "i";
          }
          function a(e3, t3, r3) {
            void 0 === r3 && (r3 = {});
            for (var n2 = r3.strict, a2 = void 0 !== n2 && n2, o2 = r3.start, l = r3.end, c = r3.encode, u = void 0 === c ? function(e4) {
              return e4;
            } : c, h = r3.delimiter, d = r3.endsWith, p = "[".concat(s(void 0 === d ? "" : d), "]|$"), f = "[".concat(s(void 0 === h ? "/#?" : h), "]"), g = void 0 === o2 || o2 ? "^" : "", m = 0; m < e3.length; m++) {
              var y = e3[m];
              if ("string" == typeof y) g += s(u(y));
              else {
                var b = s(u(y.prefix)), v = s(u(y.suffix));
                if (y.pattern) if (t3 && t3.push(y), b || v) if ("+" === y.modifier || "*" === y.modifier) {
                  var w = "*" === y.modifier ? "?" : "";
                  g += "(?:".concat(b, "((?:").concat(y.pattern, ")(?:").concat(v).concat(b, "(?:").concat(y.pattern, "))*)").concat(v, ")").concat(w);
                } else g += "(?:".concat(b, "(").concat(y.pattern, ")").concat(v, ")").concat(y.modifier);
                else {
                  if ("+" === y.modifier || "*" === y.modifier) throw TypeError('Can not repeat "'.concat(y.name, '" without a prefix and suffix'));
                  g += "(".concat(y.pattern, ")").concat(y.modifier);
                }
                else g += "(?:".concat(b).concat(v, ")").concat(y.modifier);
              }
            }
            if (void 0 === l || l) a2 || (g += "".concat(f, "?")), g += r3.endsWith ? "(?=".concat(p, ")") : "$";
            else {
              var _ = e3[e3.length - 1], S = "string" == typeof _ ? f.indexOf(_[_.length - 1]) > -1 : void 0 === _;
              a2 || (g += "(?:".concat(f, "(?=").concat(p, "))?")), S || (g += "(?=".concat(f, "|").concat(p, ")"));
            }
            return new RegExp(g, i(r3));
          }
          function o(e3, r3, n2) {
            if (e3 instanceof RegExp) {
              var s2;
              if (!r3) return e3;
              for (var l = /\((?:\?<(.*?)>)?(?!\?)/g, c = 0, u = l.exec(e3.source); u; ) r3.push({ name: u[1] || c++, prefix: "", suffix: "", modifier: "", pattern: "" }), u = l.exec(e3.source);
              return e3;
            }
            return Array.isArray(e3) ? (s2 = e3.map(function(e4) {
              return o(e4, r3, n2).source;
            }), new RegExp("(?:".concat(s2.join("|"), ")"), i(n2))) : a(t2(e3, n2), r3, n2);
          }
          Object.defineProperty(e2, "__esModule", { value: true }), e2.pathToRegexp = e2.tokensToRegexp = e2.regexpToFunction = e2.match = e2.tokensToFunction = e2.compile = e2.parse = void 0, e2.parse = t2, e2.compile = function(e3, n2) {
            return r2(t2(e3, n2), n2);
          }, e2.tokensToFunction = r2, e2.match = function(e3, t3) {
            var r3 = [];
            return n(o(e3, r3, t3), r3, t3);
          }, e2.regexpToFunction = n, e2.tokensToRegexp = a, e2.pathToRegexp = o;
        })(), t.exports = e2;
      })();
    }, 6992, (e, t, r) => {
      var n = { 943: function(t2, r2) {
        !(function(n2) {
          "use strict";
          var s2 = "function", i2 = "undefined", a = "object", o = "string", l = "major", c = "model", u = "name", h = "type", d = "vendor", p = "version", f = "architecture", g = "console", m = "mobile", y = "tablet", b = "smarttv", v = "wearable", w = "embedded", _ = "Amazon", S = "Apple", E = "ASUS", k = "BlackBerry", T = "Browser", R = "Chrome", P = "Firefox", x = "Google", A = "Huawei", O = "Microsoft", C = "Motorola", I = "Opera", N = "Samsung", j = "Sharp", $ = "Sony", L = "Xiaomi", D = "Zebra", U = "Facebook", M = "Chromium OS", q = "Mac OS", B = function(e2, t3) {
            var r3 = {};
            for (var n3 in e2) t3[n3] && t3[n3].length % 2 == 0 ? r3[n3] = t3[n3].concat(e2[n3]) : r3[n3] = e2[n3];
            return r3;
          }, F = function(e2) {
            for (var t3 = {}, r3 = 0; r3 < e2.length; r3++) t3[e2[r3].toUpperCase()] = e2[r3];
            return t3;
          }, H = function(e2, t3) {
            return typeof e2 === o && -1 !== G(t3).indexOf(G(e2));
          }, G = function(e2) {
            return e2.toLowerCase();
          }, W = function(e2, t3) {
            if (typeof e2 === o) return e2 = e2.replace(/^\s\s*/, ""), typeof t3 === i2 ? e2 : e2.substring(0, 350);
          }, V = function(e2, t3) {
            for (var r3, n3, i3, o2, l2, c2, u2 = 0; u2 < t3.length && !l2; ) {
              var h2 = t3[u2], d2 = t3[u2 + 1];
              for (r3 = n3 = 0; r3 < h2.length && !l2 && h2[r3]; ) if (l2 = h2[r3++].exec(e2)) for (i3 = 0; i3 < d2.length; i3++) c2 = l2[++n3], typeof (o2 = d2[i3]) === a && o2.length > 0 ? 2 === o2.length ? typeof o2[1] == s2 ? this[o2[0]] = o2[1].call(this, c2) : this[o2[0]] = o2[1] : 3 === o2.length ? typeof o2[1] !== s2 || o2[1].exec && o2[1].test ? this[o2[0]] = c2 ? c2.replace(o2[1], o2[2]) : void 0 : this[o2[0]] = c2 ? o2[1].call(this, c2, o2[2]) : void 0 : 4 === o2.length && (this[o2[0]] = c2 ? o2[3].call(this, c2.replace(o2[1], o2[2])) : void 0) : this[o2] = c2 || void 0;
              u2 += 2;
            }
          }, z = function(e2, t3) {
            for (var r3 in t3) if (typeof t3[r3] === a && t3[r3].length > 0) {
              for (var n3 = 0; n3 < t3[r3].length; n3++) if (H(t3[r3][n3], e2)) return "?" === r3 ? void 0 : r3;
            } else if (H(t3[r3], e2)) return "?" === r3 ? void 0 : r3;
            return e2;
          }, K = { ME: "4.90", "NT 3.11": "NT3.51", "NT 4.0": "NT4.0", 2e3: "NT 5.0", XP: ["NT 5.1", "NT 5.2"], Vista: "NT 6.0", 7: "NT 6.1", 8: "NT 6.2", 8.1: "NT 6.3", 10: ["NT 6.4", "NT 10.0"], RT: "ARM" }, J = { browser: [[/\b(?:crmo|crios)\/([\w\.]+)/i], [p, [u, "Chrome"]], [/edg(?:e|ios|a)?\/([\w\.]+)/i], [p, [u, "Edge"]], [/(opera mini)\/([-\w\.]+)/i, /(opera [mobiletab]{3,6})\b.+version\/([-\w\.]+)/i, /(opera)(?:.+version\/|[\/ ]+)([\w\.]+)/i], [u, p], [/opios[\/ ]+([\w\.]+)/i], [p, [u, I + " Mini"]], [/\bopr\/([\w\.]+)/i], [p, [u, I]], [/(kindle)\/([\w\.]+)/i, /(lunascape|maxthon|netfront|jasmine|blazer)[\/ ]?([\w\.]*)/i, /(avant |iemobile|slim)(?:browser)?[\/ ]?([\w\.]*)/i, /(ba?idubrowser)[\/ ]?([\w\.]+)/i, /(?:ms|\()(ie) ([\w\.]+)/i, /(flock|rockmelt|midori|epiphany|silk|skyfire|bolt|iron|vivaldi|iridium|phantomjs|bowser|quark|qupzilla|falkon|rekonq|puffin|brave|whale(?!.+naver)|qqbrowserlite|qq|duckduckgo)\/([-\w\.]+)/i, /(heytap|ovi)browser\/([\d\.]+)/i, /(weibo)__([\d\.]+)/i], [u, p], [/(?:\buc? ?browser|(?:juc.+)ucweb)[\/ ]?([\w\.]+)/i], [p, [u, "UC" + T]], [/microm.+\bqbcore\/([\w\.]+)/i, /\bqbcore\/([\w\.]+).+microm/i], [p, [u, "WeChat(Win) Desktop"]], [/micromessenger\/([\w\.]+)/i], [p, [u, "WeChat"]], [/konqueror\/([\w\.]+)/i], [p, [u, "Konqueror"]], [/trident.+rv[: ]([\w\.]{1,9})\b.+like gecko/i], [p, [u, "IE"]], [/ya(?:search)?browser\/([\w\.]+)/i], [p, [u, "Yandex"]], [/(avast|avg)\/([\w\.]+)/i], [[u, /(.+)/, "$1 Secure " + T], p], [/\bfocus\/([\w\.]+)/i], [p, [u, P + " Focus"]], [/\bopt\/([\w\.]+)/i], [p, [u, I + " Touch"]], [/coc_coc\w+\/([\w\.]+)/i], [p, [u, "Coc Coc"]], [/dolfin\/([\w\.]+)/i], [p, [u, "Dolphin"]], [/coast\/([\w\.]+)/i], [p, [u, I + " Coast"]], [/miuibrowser\/([\w\.]+)/i], [p, [u, "MIUI " + T]], [/fxios\/([-\w\.]+)/i], [p, [u, P]], [/\bqihu|(qi?ho?o?|360)browser/i], [[u, "360 " + T]], [/(oculus|samsung|sailfish|huawei)browser\/([\w\.]+)/i], [[u, /(.+)/, "$1 " + T], p], [/(comodo_dragon)\/([\w\.]+)/i], [[u, /_/g, " "], p], [/(electron)\/([\w\.]+) safari/i, /(tesla)(?: qtcarbrowser|\/(20\d\d\.[-\w\.]+))/i, /m?(qqbrowser|baiduboxapp|2345Explorer)[\/ ]?([\w\.]+)/i], [u, p], [/(metasr)[\/ ]?([\w\.]+)/i, /(lbbrowser)/i, /\[(linkedin)app\]/i], [u], [/((?:fban\/fbios|fb_iab\/fb4a)(?!.+fbav)|;fbav\/([\w\.]+);)/i], [[u, U], p], [/(kakao(?:talk|story))[\/ ]([\w\.]+)/i, /(naver)\(.*?(\d+\.[\w\.]+).*\)/i, /safari (line)\/([\w\.]+)/i, /\b(line)\/([\w\.]+)\/iab/i, /(chromium|instagram)[\/ ]([-\w\.]+)/i], [u, p], [/\bgsa\/([\w\.]+) .*safari\//i], [p, [u, "GSA"]], [/musical_ly(?:.+app_?version\/|_)([\w\.]+)/i], [p, [u, "TikTok"]], [/headlesschrome(?:\/([\w\.]+)| )/i], [p, [u, R + " Headless"]], [/ wv\).+(chrome)\/([\w\.]+)/i], [[u, R + " WebView"], p], [/droid.+ version\/([\w\.]+)\b.+(?:mobile safari|safari)/i], [p, [u, "Android " + T]], [/(chrome|omniweb|arora|[tizenoka]{5} ?browser)\/v?([\w\.]+)/i], [u, p], [/version\/([\w\.\,]+) .*mobile\/\w+ (safari)/i], [p, [u, "Mobile Safari"]], [/version\/([\w(\.|\,)]+) .*(mobile ?safari|safari)/i], [p, u], [/webkit.+?(mobile ?safari|safari)(\/[\w\.]+)/i], [u, [p, z, { "1.0": "/8", 1.2: "/1", 1.3: "/3", "2.0": "/412", "2.0.2": "/416", "2.0.3": "/417", "2.0.4": "/419", "?": "/" }]], [/(webkit|khtml)\/([\w\.]+)/i], [u, p], [/(navigator|netscape\d?)\/([-\w\.]+)/i], [[u, "Netscape"], p], [/mobile vr; rv:([\w\.]+)\).+firefox/i], [p, [u, P + " Reality"]], [/ekiohf.+(flow)\/([\w\.]+)/i, /(swiftfox)/i, /(icedragon|iceweasel|camino|chimera|fennec|maemo browser|minimo|conkeror|klar)[\/ ]?([\w\.\+]+)/i, /(seamonkey|k-meleon|icecat|iceape|firebird|phoenix|palemoon|basilisk|waterfox)\/([-\w\.]+)$/i, /(firefox)\/([\w\.]+)/i, /(mozilla)\/([\w\.]+) .+rv\:.+gecko\/\d+/i, /(polaris|lynx|dillo|icab|doris|amaya|w3m|netsurf|sleipnir|obigo|mosaic|(?:go|ice|up)[\. ]?browser)[-\/ ]?v?([\w\.]+)/i, /(links) \(([\w\.]+)/i, /panasonic;(viera)/i], [u, p], [/(cobalt)\/([\w\.]+)/i], [u, [p, /master.|lts./, ""]]], cpu: [[/(?:(amd|x(?:(?:86|64)[-_])?|wow|win)64)[;\)]/i], [[f, "amd64"]], [/(ia32(?=;))/i], [[f, G]], [/((?:i[346]|x)86)[;\)]/i], [[f, "ia32"]], [/\b(aarch64|arm(v?8e?l?|_?64))\b/i], [[f, "arm64"]], [/\b(arm(?:v[67])?ht?n?[fl]p?)\b/i], [[f, "armhf"]], [/windows (ce|mobile); ppc;/i], [[f, "arm"]], [/((?:ppc|powerpc)(?:64)?)(?: mac|;|\))/i], [[f, /ower/, "", G]], [/(sun4\w)[;\)]/i], [[f, "sparc"]], [/((?:avr32|ia64(?=;))|68k(?=\))|\barm(?=v(?:[1-7]|[5-7]1)l?|;|eabi)|(?=atmel )avr|(?:irix|mips|sparc)(?:64)?\b|pa-risc)/i], [[f, G]]], device: [[/\b(sch-i[89]0\d|shw-m380s|sm-[ptx]\w{2,4}|gt-[pn]\d{2,4}|sgh-t8[56]9|nexus 10)/i], [c, [d, N], [h, y]], [/\b((?:s[cgp]h|gt|sm)-\w+|sc[g-]?[\d]+a?|galaxy nexus)/i, /samsung[- ]([-\w]+)/i, /sec-(sgh\w+)/i], [c, [d, N], [h, m]], [/(?:\/|\()(ip(?:hone|od)[\w, ]*)(?:\/|;)/i], [c, [d, S], [h, m]], [/\((ipad);[-\w\),; ]+apple/i, /applecoremedia\/[\w\.]+ \((ipad)/i, /\b(ipad)\d\d?,\d\d?[;\]].+ios/i], [c, [d, S], [h, y]], [/(macintosh);/i], [c, [d, S]], [/\b(sh-?[altvz]?\d\d[a-ekm]?)/i], [c, [d, j], [h, m]], [/\b((?:ag[rs][23]?|bah2?|sht?|btv)-a?[lw]\d{2})\b(?!.+d\/s)/i], [c, [d, A], [h, y]], [/(?:huawei|honor)([-\w ]+)[;\)]/i, /\b(nexus 6p|\w{2,4}e?-[atu]?[ln][\dx][012359c][adn]?)\b(?!.+d\/s)/i], [c, [d, A], [h, m]], [/\b(poco[\w ]+)(?: bui|\))/i, /\b; (\w+) build\/hm\1/i, /\b(hm[-_ ]?note?[_ ]?(?:\d\w)?) bui/i, /\b(redmi[\-_ ]?(?:note|k)?[\w_ ]+)(?: bui|\))/i, /\b(mi[-_ ]?(?:a\d|one|one[_ ]plus|note lte|max|cc)?[_ ]?(?:\d?\w?)[_ ]?(?:plus|se|lite)?)(?: bui|\))/i], [[c, /_/g, " "], [d, L], [h, m]], [/\b(mi[-_ ]?(?:pad)(?:[\w_ ]+))(?: bui|\))/i], [[c, /_/g, " "], [d, L], [h, y]], [/; (\w+) bui.+ oppo/i, /\b(cph[12]\d{3}|p(?:af|c[al]|d\w|e[ar])[mt]\d0|x9007|a101op)\b/i], [c, [d, "OPPO"], [h, m]], [/vivo (\w+)(?: bui|\))/i, /\b(v[12]\d{3}\w?[at])(?: bui|;)/i], [c, [d, "Vivo"], [h, m]], [/\b(rmx[12]\d{3})(?: bui|;|\))/i], [c, [d, "Realme"], [h, m]], [/\b(milestone|droid(?:[2-4x]| (?:bionic|x2|pro|razr))?:?( 4g)?)\b[\w ]+build\//i, /\bmot(?:orola)?[- ](\w*)/i, /((?:moto[\w\(\) ]+|xt\d{3,4}|nexus 6)(?= bui|\)))/i], [c, [d, C], [h, m]], [/\b(mz60\d|xoom[2 ]{0,2}) build\//i], [c, [d, C], [h, y]], [/((?=lg)?[vl]k\-?\d{3}) bui| 3\.[-\w; ]{10}lg?-([06cv9]{3,4})/i], [c, [d, "LG"], [h, y]], [/(lm(?:-?f100[nv]?|-[\w\.]+)(?= bui|\))|nexus [45])/i, /\blg[-e;\/ ]+((?!browser|netcast|android tv)\w+)/i, /\blg-?([\d\w]+) bui/i], [c, [d, "LG"], [h, m]], [/(ideatab[-\w ]+)/i, /lenovo ?(s[56]000[-\w]+|tab(?:[\w ]+)|yt[-\d\w]{6}|tb[-\d\w]{6})/i], [c, [d, "Lenovo"], [h, y]], [/(?:maemo|nokia).*(n900|lumia \d+)/i, /nokia[-_ ]?([-\w\.]*)/i], [[c, /_/g, " "], [d, "Nokia"], [h, m]], [/(pixel c)\b/i], [c, [d, x], [h, y]], [/droid.+; (pixel[\daxl ]{0,6})(?: bui|\))/i], [c, [d, x], [h, m]], [/droid.+ (a?\d[0-2]{2}so|[c-g]\d{4}|so[-gl]\w+|xq-a\w[4-7][12])(?= bui|\).+chrome\/(?![1-6]{0,1}\d\.))/i], [c, [d, $], [h, m]], [/sony tablet [ps]/i, /\b(?:sony)?sgp\w+(?: bui|\))/i], [[c, "Xperia Tablet"], [d, $], [h, y]], [/ (kb2005|in20[12]5|be20[12][59])\b/i, /(?:one)?(?:plus)? (a\d0\d\d)(?: b|\))/i], [c, [d, "OnePlus"], [h, m]], [/(alexa)webm/i, /(kf[a-z]{2}wi|aeo[c-r]{2})( bui|\))/i, /(kf[a-z]+)( bui|\)).+silk\//i], [c, [d, _], [h, y]], [/((?:sd|kf)[0349hijorstuw]+)( bui|\)).+silk\//i], [[c, /(.+)/g, "Fire Phone $1"], [d, _], [h, m]], [/(playbook);[-\w\),; ]+(rim)/i], [c, d, [h, y]], [/\b((?:bb[a-f]|st[hv])100-\d)/i, /\(bb10; (\w+)/i], [c, [d, k], [h, m]], [/(?:\b|asus_)(transfo[prime ]{4,10} \w+|eeepc|slider \w+|nexus 7|padfone|p00[cj])/i], [c, [d, E], [h, y]], [/ (z[bes]6[027][012][km][ls]|zenfone \d\w?)\b/i], [c, [d, E], [h, m]], [/(nexus 9)/i], [c, [d, "HTC"], [h, y]], [/(htc)[-;_ ]{1,2}([\w ]+(?=\)| bui)|\w+)/i, /(zte)[- ]([\w ]+?)(?: bui|\/|\))/i, /(alcatel|geeksphone|nexian|panasonic(?!(?:;|\.))|sony(?!-bra))[-_ ]?([-\w]*)/i], [d, [c, /_/g, " "], [h, m]], [/droid.+; ([ab][1-7]-?[0178a]\d\d?)/i], [c, [d, "Acer"], [h, y]], [/droid.+; (m[1-5] note) bui/i, /\bmz-([-\w]{2,})/i], [c, [d, "Meizu"], [h, m]], [/(blackberry|benq|palm(?=\-)|sonyericsson|acer|asus|dell|meizu|motorola|polytron)[-_ ]?([-\w]*)/i, /(hp) ([\w ]+\w)/i, /(asus)-?(\w+)/i, /(microsoft); (lumia[\w ]+)/i, /(lenovo)[-_ ]?([-\w]+)/i, /(jolla)/i, /(oppo) ?([\w ]+) bui/i], [d, c, [h, m]], [/(kobo)\s(ereader|touch)/i, /(archos) (gamepad2?)/i, /(hp).+(touchpad(?!.+tablet)|tablet)/i, /(kindle)\/([\w\.]+)/i, /(nook)[\w ]+build\/(\w+)/i, /(dell) (strea[kpr\d ]*[\dko])/i, /(le[- ]+pan)[- ]+(\w{1,9}) bui/i, /(trinity)[- ]*(t\d{3}) bui/i, /(gigaset)[- ]+(q\w{1,9}) bui/i, /(vodafone) ([\w ]+)(?:\)| bui)/i], [d, c, [h, y]], [/(surface duo)/i], [c, [d, O], [h, y]], [/droid [\d\.]+; (fp\du?)(?: b|\))/i], [c, [d, "Fairphone"], [h, m]], [/(u304aa)/i], [c, [d, "AT&T"], [h, m]], [/\bsie-(\w*)/i], [c, [d, "Siemens"], [h, m]], [/\b(rct\w+) b/i], [c, [d, "RCA"], [h, y]], [/\b(venue[\d ]{2,7}) b/i], [c, [d, "Dell"], [h, y]], [/\b(q(?:mv|ta)\w+) b/i], [c, [d, "Verizon"], [h, y]], [/\b(?:barnes[& ]+noble |bn[rt])([\w\+ ]*) b/i], [c, [d, "Barnes & Noble"], [h, y]], [/\b(tm\d{3}\w+) b/i], [c, [d, "NuVision"], [h, y]], [/\b(k88) b/i], [c, [d, "ZTE"], [h, y]], [/\b(nx\d{3}j) b/i], [c, [d, "ZTE"], [h, m]], [/\b(gen\d{3}) b.+49h/i], [c, [d, "Swiss"], [h, m]], [/\b(zur\d{3}) b/i], [c, [d, "Swiss"], [h, y]], [/\b((zeki)?tb.*\b) b/i], [c, [d, "Zeki"], [h, y]], [/\b([yr]\d{2}) b/i, /\b(dragon[- ]+touch |dt)(\w{5}) b/i], [[d, "Dragon Touch"], c, [h, y]], [/\b(ns-?\w{0,9}) b/i], [c, [d, "Insignia"], [h, y]], [/\b((nxa|next)-?\w{0,9}) b/i], [c, [d, "NextBook"], [h, y]], [/\b(xtreme\_)?(v(1[045]|2[015]|[3469]0|7[05])) b/i], [[d, "Voice"], c, [h, m]], [/\b(lvtel\-)?(v1[12]) b/i], [[d, "LvTel"], c, [h, m]], [/\b(ph-1) /i], [c, [d, "Essential"], [h, m]], [/\b(v(100md|700na|7011|917g).*\b) b/i], [c, [d, "Envizen"], [h, y]], [/\b(trio[-\w\. ]+) b/i], [c, [d, "MachSpeed"], [h, y]], [/\btu_(1491) b/i], [c, [d, "Rotor"], [h, y]], [/(shield[\w ]+) b/i], [c, [d, "Nvidia"], [h, y]], [/(sprint) (\w+)/i], [d, c, [h, m]], [/(kin\.[onetw]{3})/i], [[c, /\./g, " "], [d, O], [h, m]], [/droid.+; (cc6666?|et5[16]|mc[239][23]x?|vc8[03]x?)\)/i], [c, [d, D], [h, y]], [/droid.+; (ec30|ps20|tc[2-8]\d[kx])\)/i], [c, [d, D], [h, m]], [/smart-tv.+(samsung)/i], [d, [h, b]], [/hbbtv.+maple;(\d+)/i], [[c, /^/, "SmartTV"], [d, N], [h, b]], [/(nux; netcast.+smarttv|lg (netcast\.tv-201\d|android tv))/i], [[d, "LG"], [h, b]], [/(apple) ?tv/i], [d, [c, S + " TV"], [h, b]], [/crkey/i], [[c, R + "cast"], [d, x], [h, b]], [/droid.+aft(\w)( bui|\))/i], [c, [d, _], [h, b]], [/\(dtv[\);].+(aquos)/i, /(aquos-tv[\w ]+)\)/i], [c, [d, j], [h, b]], [/(bravia[\w ]+)( bui|\))/i], [c, [d, $], [h, b]], [/(mitv-\w{5}) bui/i], [c, [d, L], [h, b]], [/Hbbtv.*(technisat) (.*);/i], [d, c, [h, b]], [/\b(roku)[\dx]*[\)\/]((?:dvp-)?[\d\.]*)/i, /hbbtv\/\d+\.\d+\.\d+ +\([\w\+ ]*; *([\w\d][^;]*);([^;]*)/i], [[d, W], [c, W], [h, b]], [/\b(android tv|smart[- ]?tv|opera tv|tv; rv:)\b/i], [[h, b]], [/(ouya)/i, /(nintendo) ([wids3utch]+)/i], [d, c, [h, g]], [/droid.+; (shield) bui/i], [c, [d, "Nvidia"], [h, g]], [/(playstation [345portablevi]+)/i], [c, [d, $], [h, g]], [/\b(xbox(?: one)?(?!; xbox))[\); ]/i], [c, [d, O], [h, g]], [/((pebble))app/i], [d, c, [h, v]], [/(watch)(?: ?os[,\/]|\d,\d\/)[\d\.]+/i], [c, [d, S], [h, v]], [/droid.+; (glass) \d/i], [c, [d, x], [h, v]], [/droid.+; (wt63?0{2,3})\)/i], [c, [d, D], [h, v]], [/(quest( 2| pro)?)/i], [c, [d, U], [h, v]], [/(tesla)(?: qtcarbrowser|\/[-\w\.]+)/i], [d, [h, w]], [/(aeobc)\b/i], [c, [d, _], [h, w]], [/droid .+?; ([^;]+?)(?: bui|\) applew).+? mobile safari/i], [c, [h, m]], [/droid .+?; ([^;]+?)(?: bui|\) applew).+?(?! mobile) safari/i], [c, [h, y]], [/\b((tablet|tab)[;\/]|focus\/\d(?!.+mobile))/i], [[h, y]], [/(phone|mobile(?:[;\/]| [ \w\/\.]*safari)|pda(?=.+windows ce))/i], [[h, m]], [/(android[-\w\. ]{0,9});.+buil/i], [c, [d, "Generic"]]], engine: [[/windows.+ edge\/([\w\.]+)/i], [p, [u, "EdgeHTML"]], [/webkit\/537\.36.+chrome\/(?!27)([\w\.]+)/i], [p, [u, "Blink"]], [/(presto)\/([\w\.]+)/i, /(webkit|trident|netfront|netsurf|amaya|lynx|w3m|goanna)\/([\w\.]+)/i, /ekioh(flow)\/([\w\.]+)/i, /(khtml|tasman|links)[\/ ]\(?([\w\.]+)/i, /(icab)[\/ ]([23]\.[\d\.]+)/i, /\b(libweb)/i], [u, p], [/rv\:([\w\.]{1,9})\b.+(gecko)/i], [p, u]], os: [[/microsoft (windows) (vista|xp)/i], [u, p], [/(windows) nt 6\.2; (arm)/i, /(windows (?:phone(?: os)?|mobile))[\/ ]?([\d\.\w ]*)/i, /(windows)[\/ ]?([ntce\d\. ]+\w)(?!.+xbox)/i], [u, [p, z, K]], [/(win(?=3|9|n)|win 9x )([nt\d\.]+)/i], [[u, "Windows"], [p, z, K]], [/ip[honead]{2,4}\b(?:.*os ([\w]+) like mac|; opera)/i, /ios;fbsv\/([\d\.]+)/i, /cfnetwork\/.+darwin/i], [[p, /_/g, "."], [u, "iOS"]], [/(mac os x) ?([\w\. ]*)/i, /(macintosh|mac_powerpc\b)(?!.+haiku)/i], [[u, q], [p, /_/g, "."]], [/droid ([\w\.]+)\b.+(android[- ]x86|harmonyos)/i], [p, u], [/(android|webos|qnx|bada|rim tablet os|maemo|meego|sailfish)[-\/ ]?([\w\.]*)/i, /(blackberry)\w*\/([\w\.]*)/i, /(tizen|kaios)[\/ ]([\w\.]+)/i, /\((series40);/i], [u, p], [/\(bb(10);/i], [p, [u, k]], [/(?:symbian ?os|symbos|s60(?=;)|series60)[-\/ ]?([\w\.]*)/i], [p, [u, "Symbian"]], [/mozilla\/[\d\.]+ \((?:mobile|tablet|tv|mobile; [\w ]+); rv:.+ gecko\/([\w\.]+)/i], [p, [u, P + " OS"]], [/web0s;.+rt(tv)/i, /\b(?:hp)?wos(?:browser)?\/([\w\.]+)/i], [p, [u, "webOS"]], [/watch(?: ?os[,\/]|\d,\d\/)([\d\.]+)/i], [p, [u, "watchOS"]], [/crkey\/([\d\.]+)/i], [p, [u, R + "cast"]], [/(cros) [\w]+(?:\)| ([\w\.]+)\b)/i], [[u, M], p], [/panasonic;(viera)/i, /(netrange)mmh/i, /(nettv)\/(\d+\.[\w\.]+)/i, /(nintendo|playstation) ([wids345portablevuch]+)/i, /(xbox); +xbox ([^\);]+)/i, /\b(joli|palm)\b ?(?:os)?\/?([\w\.]*)/i, /(mint)[\/\(\) ]?(\w*)/i, /(mageia|vectorlinux)[; ]/i, /([kxln]?ubuntu|debian|suse|opensuse|gentoo|arch(?= linux)|slackware|fedora|mandriva|centos|pclinuxos|red ?hat|zenwalk|linpus|raspbian|plan 9|minix|risc os|contiki|deepin|manjaro|elementary os|sabayon|linspire)(?: gnu\/linux)?(?: enterprise)?(?:[- ]linux)?(?:-gnu)?[-\/ ]?(?!chrom|package)([-\w\.]*)/i, /(hurd|linux) ?([\w\.]*)/i, /(gnu) ?([\w\.]*)/i, /\b([-frentopcghs]{0,5}bsd|dragonfly)[\/ ]?(?!amd|[ix346]{1,2}86)([\w\.]*)/i, /(haiku) (\w+)/i], [u, p], [/(sunos) ?([\w\.\d]*)/i], [[u, "Solaris"], p], [/((?:open)?solaris)[-\/ ]?([\w\.]*)/i, /(aix) ((\d)(?=\.|\)| )[\w\.])*/i, /\b(beos|os\/2|amigaos|morphos|openvms|fuchsia|hp-ux|serenityos)/i, /(unix) ?([\w\.]*)/i], [u, p]] }, X = function(e2, t3) {
            if (typeof e2 === a && (t3 = e2, e2 = void 0), !(this instanceof X)) return new X(e2, t3).getResult();
            var r3 = typeof n2 !== i2 && n2.navigator ? n2.navigator : void 0, g2 = e2 || (r3 && r3.userAgent ? r3.userAgent : ""), b2 = r3 && r3.userAgentData ? r3.userAgentData : void 0, v2 = t3 ? B(J, t3) : J, w2 = r3 && r3.userAgent == g2;
            return this.getBrowser = function() {
              var e3, t4 = {};
              return t4[u] = void 0, t4[p] = void 0, V.call(t4, g2, v2.browser), t4[l] = typeof (e3 = t4[p]) === o ? e3.replace(/[^\d\.]/g, "").split(".")[0] : void 0, w2 && r3 && r3.brave && typeof r3.brave.isBrave == s2 && (t4[u] = "Brave"), t4;
            }, this.getCPU = function() {
              var e3 = {};
              return e3[f] = void 0, V.call(e3, g2, v2.cpu), e3;
            }, this.getDevice = function() {
              var e3 = {};
              return e3[d] = void 0, e3[c] = void 0, e3[h] = void 0, V.call(e3, g2, v2.device), w2 && !e3[h] && b2 && b2.mobile && (e3[h] = m), w2 && "Macintosh" == e3[c] && r3 && typeof r3.standalone !== i2 && r3.maxTouchPoints && r3.maxTouchPoints > 2 && (e3[c] = "iPad", e3[h] = y), e3;
            }, this.getEngine = function() {
              var e3 = {};
              return e3[u] = void 0, e3[p] = void 0, V.call(e3, g2, v2.engine), e3;
            }, this.getOS = function() {
              var e3 = {};
              return e3[u] = void 0, e3[p] = void 0, V.call(e3, g2, v2.os), w2 && !e3[u] && b2 && "Unknown" != b2.platform && (e3[u] = b2.platform.replace(/chrome os/i, M).replace(/macos/i, q)), e3;
            }, this.getResult = function() {
              return { ua: this.getUA(), browser: this.getBrowser(), engine: this.getEngine(), os: this.getOS(), device: this.getDevice(), cpu: this.getCPU() };
            }, this.getUA = function() {
              return g2;
            }, this.setUA = function(e3) {
              return g2 = typeof e3 === o && e3.length > 350 ? W(e3, 350) : e3, this;
            }, this.setUA(g2), this;
          };
          if (X.VERSION = "1.0.35", X.BROWSER = F([u, p, l]), X.CPU = F([f]), X.DEVICE = F([c, d, h, g, m, b, y, v, w]), X.ENGINE = X.OS = F([u, p]), typeof r2 !== i2) t2.exports && (r2 = t2.exports = X), r2.UAParser = X;
          else if (typeof define === s2 && define.amd) e.r, void 0 !== X && e.v(X);
          else typeof n2 !== i2 && (n2.UAParser = X);
          var Y = typeof n2 !== i2 && (n2.jQuery || n2.Zepto);
          if (Y && !Y.ua) {
            var Q = new X();
            Y.ua = Q.getResult(), Y.ua.get = function() {
              return Q.getUA();
            }, Y.ua.set = function(e2) {
              Q.setUA(e2);
              var t3 = Q.getResult();
              for (var r3 in t3) Y.ua[r3] = t3[r3];
            };
          }
        })(this);
      } }, s = {};
      function i(e2) {
        var t2 = s[e2];
        if (void 0 !== t2) return t2.exports;
        var r2 = s[e2] = { exports: {} }, a = true;
        try {
          n[e2].call(r2.exports, r2, r2.exports, i), a = false;
        } finally {
          a && delete s[e2];
        }
        return r2.exports;
      }
      i.ab = "/ROOT/node_modules/next/dist/compiled/ua-parser-js/", t.exports = i(943);
    }, 89997, (e) => {
      "use strict";
      let t, r, n, s, i;
      async function a() {
        return "_ENTRIES" in globalThis && _ENTRIES.middleware_instrumentation && await _ENTRIES.middleware_instrumentation;
      }
      e.i(21025);
      let o = null;
      async function l() {
        if ("phase-production-build" === process.env.NEXT_PHASE) return;
        o || (o = a());
        let e10 = await o;
        if (null == e10 ? void 0 : e10.register) try {
          await e10.register();
        } catch (e11) {
          throw e11.message = `An error occurred while loading instrumentation hook: ${e11.message}`, e11;
        }
      }
      async function c(...e10) {
        let t10 = await a();
        try {
          var r10;
          await (null == t10 || null == (r10 = t10.onRequestError) ? void 0 : r10.call(t10, ...e10));
        } catch (e11) {
          console.error("Error in instrumentation.onRequestError:", e11);
        }
      }
      let u = null;
      class h extends Error {
        constructor({ page: e10 }) {
          super(`The middleware "${e10}" accepts an async API directly with the form:
  
  export function middleware(request, event) {
    return NextResponse.redirect('/new-location')
  }
  
  Read more: https://nextjs.org/docs/messages/middleware-new-signature
  `);
        }
      }
      class d extends Error {
        constructor() {
          super("The request.page has been deprecated in favour of `URLPattern`.\n  Read more: https://nextjs.org/docs/messages/middleware-request-page\n  ");
        }
      }
      class p extends Error {
        constructor() {
          super("The request.ua has been removed in favour of `userAgent` function.\n  Read more: https://nextjs.org/docs/messages/middleware-parse-user-agent\n  ");
        }
      }
      let f = "x-prerender-revalidate", g = "x-prerender-revalidate-if-generated", m = ".segments", y = ".segment.rsc", b = ".rsc", v = ".json", w = ".meta", _ = "x-next-cache-tags", S = "x-next-revalidated-tags", E = "_N_T_", k = { shared: "shared", reactServerComponents: "rsc", serverSideRendering: "ssr", actionBrowser: "action-browser", apiNode: "api-node", apiEdge: "api-edge", middleware: "middleware", instrument: "instrument", edgeAsset: "edge-asset", appPagesBrowser: "app-pages-browser", pagesDirBrowser: "pages-dir-browser", pagesDirEdge: "pages-dir-edge", pagesDirNode: "pages-dir-node" };
      function T(e10) {
        var t10, r10, n10, s10, i10, a2 = [], o2 = 0;
        function l2() {
          for (; o2 < e10.length && /\s/.test(e10.charAt(o2)); ) o2 += 1;
          return o2 < e10.length;
        }
        for (; o2 < e10.length; ) {
          for (t10 = o2, i10 = false; l2(); ) if ("," === (r10 = e10.charAt(o2))) {
            for (n10 = o2, o2 += 1, l2(), s10 = o2; o2 < e10.length && "=" !== (r10 = e10.charAt(o2)) && ";" !== r10 && "," !== r10; ) o2 += 1;
            o2 < e10.length && "=" === e10.charAt(o2) ? (i10 = true, o2 = s10, a2.push(e10.substring(t10, n10)), t10 = o2) : o2 = n10 + 1;
          } else o2 += 1;
          (!i10 || o2 >= e10.length) && a2.push(e10.substring(t10, e10.length));
        }
        return a2;
      }
      function R(e10) {
        let t10 = {}, r10 = [];
        if (e10) for (let [n10, s10] of e10.entries()) "set-cookie" === n10.toLowerCase() ? (r10.push(...T(s10)), t10[n10] = 1 === r10.length ? r10[0] : r10) : t10[n10] = s10;
        return t10;
      }
      function P(e10) {
        try {
          return String(new URL(String(e10)));
        } catch (t10) {
          throw Error(`URL is malformed "${String(e10)}". Please use only absolute URLs - https://nextjs.org/docs/messages/middleware-relative-urls`, { cause: t10 });
        }
      }
      ({ ...k, GROUP: { builtinReact: [k.reactServerComponents, k.actionBrowser], serverOnly: [k.reactServerComponents, k.actionBrowser, k.instrument, k.middleware], neutralTarget: [k.apiNode, k.apiEdge], clientOnly: [k.serverSideRendering, k.appPagesBrowser], bundled: [k.reactServerComponents, k.actionBrowser, k.serverSideRendering, k.appPagesBrowser, k.shared, k.instrument, k.middleware], appPages: [k.reactServerComponents, k.serverSideRendering, k.appPagesBrowser, k.actionBrowser] } });
      let x = /* @__PURE__ */ Symbol("response"), A = /* @__PURE__ */ Symbol("passThrough"), O = /* @__PURE__ */ Symbol("waitUntil");
      class C {
        constructor(e10, t10) {
          this[A] = false, this[O] = t10 ? { kind: "external", function: t10 } : { kind: "internal", promises: [] };
        }
        respondWith(e10) {
          this[x] || (this[x] = Promise.resolve(e10));
        }
        passThroughOnException() {
          this[A] = true;
        }
        waitUntil(e10) {
          if ("external" === this[O].kind) return (0, this[O].function)(e10);
          this[O].promises.push(e10);
        }
      }
      class I extends C {
        constructor(e10) {
          var t10;
          super(e10.request, null == (t10 = e10.context) ? void 0 : t10.waitUntil), this.sourcePage = e10.page;
        }
        get request() {
          throw new h({ page: this.sourcePage });
        }
        respondWith() {
          throw new h({ page: this.sourcePage });
        }
      }
      function N(e10) {
        return 47 === e10.charCodeAt(e10.length - 1) && e10.length > 1 ? e10.slice(0, -1) : e10;
      }
      function j(e10) {
        let t10 = e10.indexOf("#"), r10 = e10.indexOf("?"), n10 = r10 > -1 && (t10 < 0 || r10 < t10);
        return n10 || t10 > -1 ? { pathname: e10.substring(0, n10 ? r10 : t10), query: n10 ? e10.substring(r10, t10 > -1 ? t10 : void 0) : "", hash: t10 > -1 ? e10.slice(t10) : "" } : { pathname: e10, query: "", hash: "" };
      }
      function $(e10, t10) {
        if (!e10.startsWith("/") || !t10) return e10;
        let { pathname: r10, query: n10, hash: s10 } = j(e10);
        return `${t10}${r10}${n10}${s10}`;
      }
      function L(e10, t10) {
        if (!e10.startsWith("/") || !t10) return e10;
        let { pathname: r10, query: n10, hash: s10 } = j(e10);
        return `${r10}${t10}${n10}${s10}`;
      }
      function D(e10, t10) {
        if ("string" != typeof e10) return false;
        let { pathname: r10 } = j(e10);
        return r10 === t10 || r10.startsWith(t10 + "/");
      }
      let U = /* @__PURE__ */ new WeakMap();
      function M(e10, t10) {
        let r10;
        if (!t10) return { pathname: e10 };
        let n10 = U.get(t10);
        n10 || (n10 = t10.map((e11) => e11.toLowerCase()), U.set(t10, n10));
        let s10 = e10.split("/", 2);
        if (!s10[1]) return { pathname: e10 };
        let i10 = s10[1].toLowerCase(), a2 = n10.indexOf(i10);
        return a2 < 0 ? { pathname: e10 } : (r10 = t10[a2], { pathname: e10 = e10.slice(r10.length + 1) || "/", detectedLocale: r10 });
      }
      let q = /^(?:127(?:\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)){3}|\[::1\]|localhost)$/;
      function B(e10, t10) {
        let r10 = new URL(String(e10), t10 && String(t10));
        return q.test(r10.hostname) && (r10.hostname = "localhost"), r10;
      }
      let F = /* @__PURE__ */ Symbol("NextURLInternal");
      class H {
        constructor(e10, t10, r10) {
          let n10, s10;
          "object" == typeof t10 && "pathname" in t10 || "string" == typeof t10 ? (n10 = t10, s10 = r10 || {}) : s10 = r10 || t10 || {}, this[F] = { url: B(e10, n10 ?? s10.base), options: s10, basePath: "" }, this.analyze();
        }
        analyze() {
          var e10, t10, r10, n10, s10;
          let i10 = (function(e11, t11) {
            let { basePath: r11, i18n: n11, trailingSlash: s11 } = t11.nextConfig ?? {}, i11 = { pathname: e11, trailingSlash: "/" !== e11 ? e11.endsWith("/") : s11 };
            r11 && D(i11.pathname, r11) && (i11.pathname = (function(e12, t12) {
              if (!D(e12, t12)) return e12;
              let r12 = e12.slice(t12.length);
              return r12.startsWith("/") ? r12 : `/${r12}`;
            })(i11.pathname, r11), i11.basePath = r11);
            let a3 = i11.pathname;
            if (i11.pathname.startsWith("/_next/data/") && i11.pathname.endsWith(".json")) {
              let e12 = i11.pathname.replace(/^\/_next\/data\//, "").replace(/\.json$/, "").split("/");
              i11.buildId = e12[0], a3 = "index" !== e12[1] ? `/${e12.slice(1).join("/")}` : "/", true === t11.parseData && (i11.pathname = a3);
            }
            if (n11) {
              let e12 = t11.i18nProvider ? t11.i18nProvider.analyze(i11.pathname) : M(i11.pathname, n11.locales);
              i11.locale = e12.detectedLocale, i11.pathname = e12.pathname ?? i11.pathname, !e12.detectedLocale && i11.buildId && (e12 = t11.i18nProvider ? t11.i18nProvider.analyze(a3) : M(a3, n11.locales)).detectedLocale && (i11.locale = e12.detectedLocale);
            }
            return i11;
          })(this[F].url.pathname, { nextConfig: this[F].options.nextConfig, parseData: true, i18nProvider: this[F].options.i18nProvider }), a2 = (function(e11, t11) {
            let r11;
            if (t11?.host && !Array.isArray(t11.host)) r11 = t11.host.toString().split(":", 1)[0];
            else {
              if (!e11.hostname) return;
              r11 = e11.hostname;
            }
            return r11.toLowerCase();
          })(this[F].url, this[F].options.headers);
          this[F].domainLocale = this[F].options.i18nProvider ? this[F].options.i18nProvider.detectDomainLocale(a2) : (function(e11, t11, r11) {
            if (e11) {
              for (let n11 of (r11 && (r11 = r11.toLowerCase()), e11)) if (t11 === n11.domain?.split(":", 1)[0].toLowerCase() || r11 === n11.defaultLocale.toLowerCase() || n11.locales?.some((e12) => e12.toLowerCase() === r11)) return n11;
            }
          })(null == (t10 = this[F].options.nextConfig) || null == (e10 = t10.i18n) ? void 0 : e10.domains, a2);
          let o2 = (null == (r10 = this[F].domainLocale) ? void 0 : r10.defaultLocale) || (null == (s10 = this[F].options.nextConfig) || null == (n10 = s10.i18n) ? void 0 : n10.defaultLocale);
          this[F].url.pathname = i10.pathname, this[F].defaultLocale = o2, this[F].basePath = i10.basePath ?? "", this[F].buildId = i10.buildId, this[F].locale = i10.locale ?? o2, this[F].trailingSlash = i10.trailingSlash;
        }
        formatPathname() {
          var e10;
          let t10;
          return t10 = (function(e11, t11, r10, n10) {
            if (!t11 || t11 === r10) return e11;
            let s10 = e11.toLowerCase();
            return !n10 && (D(s10, "/api") || D(s10, `/${t11.toLowerCase()}`)) ? e11 : $(e11, `/${t11}`);
          })((e10 = { basePath: this[F].basePath, buildId: this[F].buildId, defaultLocale: this[F].options.forceLocale ? void 0 : this[F].defaultLocale, locale: this[F].locale, pathname: this[F].url.pathname, trailingSlash: this[F].trailingSlash }).pathname, e10.locale, e10.buildId ? void 0 : e10.defaultLocale, e10.ignorePrefix), (e10.buildId || !e10.trailingSlash) && (t10 = N(t10)), e10.buildId && (t10 = L($(t10, `/_next/data/${e10.buildId}`), "/" === e10.pathname ? "index.json" : ".json")), t10 = $(t10, e10.basePath), !e10.buildId && e10.trailingSlash ? t10.endsWith("/") ? t10 : L(t10, "/") : N(t10);
        }
        formatSearch() {
          return this[F].url.search;
        }
        get buildId() {
          return this[F].buildId;
        }
        set buildId(e10) {
          this[F].buildId = e10;
        }
        get locale() {
          return this[F].locale ?? "";
        }
        set locale(e10) {
          var t10, r10;
          if (!this[F].locale || !(null == (r10 = this[F].options.nextConfig) || null == (t10 = r10.i18n) ? void 0 : t10.locales.includes(e10))) throw TypeError(`The NextURL configuration includes no locale "${e10}"`);
          this[F].locale = e10;
        }
        get defaultLocale() {
          return this[F].defaultLocale;
        }
        get domainLocale() {
          return this[F].domainLocale;
        }
        get searchParams() {
          return this[F].url.searchParams;
        }
        get host() {
          return this[F].url.host;
        }
        set host(e10) {
          this[F].url.host = e10;
        }
        get hostname() {
          return this[F].url.hostname;
        }
        set hostname(e10) {
          this[F].url.hostname = e10;
        }
        get port() {
          return this[F].url.port;
        }
        set port(e10) {
          this[F].url.port = e10;
        }
        get protocol() {
          return this[F].url.protocol;
        }
        set protocol(e10) {
          this[F].url.protocol = e10;
        }
        get href() {
          let e10 = this.formatPathname(), t10 = this.formatSearch();
          return `${this.protocol}//${this.host}${e10}${t10}${this.hash}`;
        }
        set href(e10) {
          this[F].url = B(e10), this.analyze();
        }
        get origin() {
          return this[F].url.origin;
        }
        get pathname() {
          return this[F].url.pathname;
        }
        set pathname(e10) {
          this[F].url.pathname = e10;
        }
        get hash() {
          return this[F].url.hash;
        }
        set hash(e10) {
          this[F].url.hash = e10;
        }
        get search() {
          return this[F].url.search;
        }
        set search(e10) {
          this[F].url.search = e10;
        }
        get password() {
          return this[F].url.password;
        }
        set password(e10) {
          this[F].url.password = e10;
        }
        get username() {
          return this[F].url.username;
        }
        set username(e10) {
          this[F].url.username = e10;
        }
        get basePath() {
          return this[F].basePath;
        }
        set basePath(e10) {
          this[F].basePath = e10.startsWith("/") ? e10 : `/${e10}`;
        }
        toString() {
          return this.href;
        }
        toJSON() {
          return this.href;
        }
        [/* @__PURE__ */ Symbol.for("edge-runtime.inspect.custom")]() {
          return { href: this.href, origin: this.origin, protocol: this.protocol, username: this.username, password: this.password, host: this.host, hostname: this.hostname, port: this.port, pathname: this.pathname, search: this.search, searchParams: this.searchParams, hash: this.hash };
        }
        clone() {
          return new H(String(this), this[F].options);
        }
      }
      var G, W, V, z, K, J, X, Y, Q, Z, ee, et, er, en, es, ei, ea, eo, el, ec, eu, eh, ed, ep, ef, eg, em, ey, eb, ev, ew, e_, eS, eE, ek, eT = e.i(9254);
      let eR = /* @__PURE__ */ Symbol("internal request");
      class eP extends Request {
        constructor(e10, t10 = {}) {
          let r10 = "string" != typeof e10 && "url" in e10 ? e10.url : String(e10);
          P(r10), t10.body && "half" !== t10.duplex && (t10.duplex = "half"), e10 instanceof Request ? super(e10, t10) : super(r10, t10);
          let n10 = new H(r10, { headers: R(this.headers), nextConfig: t10.nextConfig });
          this[eR] = { cookies: new eT.RequestCookies(this.headers), nextUrl: n10, url: n10.toString() };
        }
        [/* @__PURE__ */ Symbol.for("edge-runtime.inspect.custom")]() {
          return { cookies: this.cookies, nextUrl: this.nextUrl, url: this.url, bodyUsed: this.bodyUsed, cache: this.cache, credentials: this.credentials, destination: this.destination, headers: Object.fromEntries(this.headers), integrity: this.integrity, keepalive: this.keepalive, method: this.method, mode: this.mode, redirect: this.redirect, referrer: this.referrer, referrerPolicy: this.referrerPolicy, signal: this.signal };
        }
        get cookies() {
          return this[eR].cookies;
        }
        get nextUrl() {
          return this[eR].nextUrl;
        }
        get page() {
          throw new d();
        }
        get ua() {
          throw new p();
        }
        get url() {
          return this[eR].url;
        }
      }
      class ex {
        static get(e10, t10, r10) {
          let n10 = Reflect.get(e10, t10, r10);
          return "function" == typeof n10 ? n10.bind(e10) : n10;
        }
        static set(e10, t10, r10, n10) {
          return Reflect.set(e10, t10, r10, n10);
        }
        static has(e10, t10) {
          return Reflect.has(e10, t10);
        }
        static deleteProperty(e10, t10) {
          return Reflect.deleteProperty(e10, t10);
        }
      }
      let eA = /* @__PURE__ */ Symbol("internal response"), eO = /* @__PURE__ */ new Set([301, 302, 303, 307, 308]);
      function eC(e10, t10) {
        var r10;
        if (null == e10 || null == (r10 = e10.request) ? void 0 : r10.headers) {
          if (!(e10.request.headers instanceof Headers)) throw Error("request.headers must be an instance of Headers");
          let r11 = [];
          for (let [n10, s10] of e10.request.headers) t10.set("x-middleware-request-" + n10, s10), r11.push(n10);
          t10.set("x-middleware-override-headers", r11.join(","));
        }
      }
      class eI extends Response {
        constructor(e10, t10 = {}) {
          super(e10, t10);
          let r10 = this.headers, n10 = new Proxy(new eT.ResponseCookies(r10), { get(e11, n11, s10) {
            switch (n11) {
              case "delete":
              case "set":
                return (...s11) => {
                  let i10 = Reflect.apply(e11[n11], e11, s11), a2 = new Headers(r10);
                  return i10 instanceof eT.ResponseCookies && r10.set("x-middleware-set-cookie", i10.getAll().map((e12) => (0, eT.stringifyCookie)(e12)).join(",")), eC(t10, a2), i10;
                };
              default:
                return ex.get(e11, n11, s10);
            }
          } });
          this[eA] = { cookies: n10, url: t10.url ? new H(t10.url, { headers: R(r10), nextConfig: t10.nextConfig }) : void 0 };
        }
        [/* @__PURE__ */ Symbol.for("edge-runtime.inspect.custom")]() {
          return { cookies: this.cookies, url: this.url, body: this.body, bodyUsed: this.bodyUsed, headers: Object.fromEntries(this.headers), ok: this.ok, redirected: this.redirected, status: this.status, statusText: this.statusText, type: this.type };
        }
        get cookies() {
          return this[eA].cookies;
        }
        static json(e10, t10) {
          let r10 = Response.json(e10, t10);
          return new eI(r10.body, r10);
        }
        static redirect(e10, t10) {
          let r10 = "number" == typeof t10 ? t10 : (null == t10 ? void 0 : t10.status) ?? 307;
          if (!eO.has(r10)) throw RangeError('Failed to execute "redirect" on "response": Invalid status code');
          let n10 = "object" == typeof t10 ? t10 : {}, s10 = new Headers(null == n10 ? void 0 : n10.headers);
          return s10.set("Location", P(e10)), new eI(null, { ...n10, headers: s10, status: r10 });
        }
        static rewrite(e10, t10) {
          let r10 = new Headers(null == t10 ? void 0 : t10.headers);
          return r10.set("x-middleware-rewrite", P(e10)), eC(t10, r10), new eI(null, { ...t10, headers: r10 });
        }
        static next(e10) {
          let t10 = new Headers(null == e10 ? void 0 : e10.headers);
          return t10.set("x-middleware-next", "1"), eC(e10, t10), new eI(null, { ...e10, headers: t10 });
        }
      }
      function eN(e10, t10) {
        let r10 = "string" == typeof t10 ? new URL(t10) : t10, n10 = new URL(e10, t10), s10 = n10.origin === r10.origin;
        return { url: s10 ? n10.toString().slice(r10.origin.length) : n10.toString(), isRelative: s10 };
      }
      let ej = "next-router-prefetch", e$ = ["rsc", "next-router-state-tree", ej, "next-hmr-refresh", "next-router-segment-prefetch"], eL = "_rsc";
      function eD(e10) {
        return e10.startsWith("/") ? e10 : `/${e10}`;
      }
      function eU(e10) {
        return eD(e10.split("/").reduce((e11, t10, r10, n10) => t10 ? "(" === t10[0] && t10.endsWith(")") || "@" === t10[0] || ("page" === t10 || "route" === t10) && r10 === n10.length - 1 ? e11 : `${e11}/${t10}` : e11, ""));
      }
      class eM extends Error {
        constructor() {
          super("Headers cannot be modified. Read more: https://nextjs.org/docs/app/api-reference/functions/headers");
        }
        static callable() {
          throw new eM();
        }
      }
      class eq extends Headers {
        constructor(e10) {
          super(), this.headers = new Proxy(e10, { get(t10, r10, n10) {
            if ("symbol" == typeof r10) return ex.get(t10, r10, n10);
            let s10 = r10.toLowerCase(), i10 = Object.keys(e10).find((e11) => e11.toLowerCase() === s10);
            if (void 0 !== i10) return ex.get(t10, i10, n10);
          }, set(t10, r10, n10, s10) {
            if ("symbol" == typeof r10) return ex.set(t10, r10, n10, s10);
            let i10 = r10.toLowerCase(), a2 = Object.keys(e10).find((e11) => e11.toLowerCase() === i10);
            return ex.set(t10, a2 ?? r10, n10, s10);
          }, has(t10, r10) {
            if ("symbol" == typeof r10) return ex.has(t10, r10);
            let n10 = r10.toLowerCase(), s10 = Object.keys(e10).find((e11) => e11.toLowerCase() === n10);
            return void 0 !== s10 && ex.has(t10, s10);
          }, deleteProperty(t10, r10) {
            if ("symbol" == typeof r10) return ex.deleteProperty(t10, r10);
            let n10 = r10.toLowerCase(), s10 = Object.keys(e10).find((e11) => e11.toLowerCase() === n10);
            return void 0 === s10 || ex.deleteProperty(t10, s10);
          } });
        }
        static seal(e10, t10) {
          let r10, n10 = t10 && t10.size > 0 ? (e11) => t10.has(e11.toLowerCase()) : null, s10 = new Proxy(e10, { get(e11, t11, n11) {
            switch (t11) {
              case "append":
              case "delete":
              case "set":
                return eM.callable;
              case Symbol.iterator:
                return r10[Symbol.iterator];
              case "get":
              case "has":
              case "getSetCookie":
              case "keys":
              case "values":
              case "entries":
              case "forEach":
                return r10[t11];
              default:
                return ex.get(e11, t11, n11);
            }
          } });
          return r10 = n10 ? /* @__PURE__ */ (function(e11, t11, r11) {
            function* n11() {
              for (let t12 of e11.entries()) r11(t12[0]) || (yield t12);
            }
            return { entries: n11, [Symbol.iterator]: n11, get: (t12) => r11(t12) ? null : e11.get(t12), has: (t12) => !r11(t12) && e11.has(t12), getSetCookie: () => r11("set-cookie") ? [] : e11.getSetCookie(), *keys() {
              for (let t12 of e11.keys()) r11(t12) || (yield t12);
            }, *values() {
              for (let [, e12] of n11()) yield e12;
            }, forEach(e12, r12) {
              for (let [s11, i10] of n11()) e12.call(r12, i10, s11, t11);
            } };
          })(e10, s10, n10) : { get: e10.get.bind(e10), has: e10.has.bind(e10), getSetCookie: e10.getSetCookie.bind(e10), keys: e10.keys.bind(e10), values: e10.values.bind(e10), entries: e10.entries.bind(e10), [Symbol.iterator]: e10[Symbol.iterator].bind(e10), forEach(t11, r11) {
            for (let [n11, i10] of e10.entries()) t11.call(r11, i10, n11, s10);
          } }, s10;
        }
        static fresh(e10) {
          return new Proxy(e10, { get: (e11, t10, r10) => ex.get(e11, t10, r10) });
        }
        merge(e10) {
          return Array.isArray(e10) ? e10.join(", ") : e10;
        }
        static from(e10) {
          return e10 instanceof Headers ? e10 : new eq(e10);
        }
        append(e10, t10) {
          let r10 = this.headers[e10];
          "string" == typeof r10 ? this.headers[e10] = [r10, t10] : Array.isArray(r10) ? r10.push(t10) : this.headers[e10] = t10;
        }
        delete(e10) {
          delete this.headers[e10];
        }
        get(e10) {
          let t10 = this.headers[e10];
          return void 0 !== t10 ? this.merge(t10) : null;
        }
        has(e10) {
          return void 0 !== this.headers[e10];
        }
        set(e10, t10) {
          this.headers[e10] = t10;
        }
        forEach(e10, t10) {
          for (let [r10, n10] of this.entries()) e10.call(t10, n10, r10, this);
        }
        *entries() {
          for (let e10 of Object.keys(this.headers)) {
            let t10 = e10.toLowerCase(), r10 = this.get(t10);
            yield [t10, r10];
          }
        }
        *keys() {
          for (let e10 of Object.keys(this.headers)) {
            let t10 = e10.toLowerCase();
            yield t10;
          }
        }
        *values() {
          for (let e10 of Object.keys(this.headers)) {
            let t10 = this.get(e10);
            yield t10;
          }
        }
        [Symbol.iterator]() {
          return this.entries();
        }
      }
      var eB = e.i(56704);
      class eF extends Error {
        constructor() {
          super("Cookies can only be modified in a Server Action or Route Handler. Read more: https://nextjs.org/docs/app/api-reference/functions/cookies#options");
        }
        static callable() {
          throw new eF();
        }
      }
      class eH {
        static seal(e10) {
          return new Proxy(e10, { get(e11, t10, r10) {
            switch (t10) {
              case "clear":
              case "delete":
              case "set":
                return eF.callable;
              default:
                return ex.get(e11, t10, r10);
            }
          } });
        }
        static fresh(e10) {
          return new Proxy(e10, { get: (e11, t10, r10) => ex.get(e11, t10, r10) });
        }
      }
      let eG = /* @__PURE__ */ Symbol.for("next.mutated.cookies");
      class eW {
        static wrap(e10, t10) {
          let r10 = new eT.ResponseCookies(new Headers());
          for (let t11 of e10.getAll()) r10.set(t11);
          let n10 = [], s10 = /* @__PURE__ */ new Set(), i10 = () => {
            let e11 = eB.workAsyncStorage.getStore();
            if (e11 && (e11.pathWasRevalidated = 1), n10 = r10.getAll().filter((e12) => s10.has(e12.name)), t10) {
              let e12 = [];
              for (let t11 of n10) {
                let r11 = new eT.ResponseCookies(new Headers());
                r11.set(t11), e12.push(r11.toString());
              }
              t10(e12);
            }
          }, a2 = new Proxy(r10, { get(e11, t11, r11) {
            switch (t11) {
              case eG:
                return n10;
              case "delete":
                return function(...t12) {
                  s10.add("string" == typeof t12[0] ? t12[0] : t12[0].name);
                  try {
                    return e11.delete(...t12), a2;
                  } finally {
                    i10();
                  }
                };
              case "set":
                return function(...t12) {
                  s10.add("string" == typeof t12[0] ? t12[0] : t12[0].name);
                  try {
                    return e11.set(...t12), a2;
                  } finally {
                    i10();
                  }
                };
              default:
                return ex.get(e11, t11, r11);
            }
          } });
          return a2;
        }
      }
      function eV(e10, t10) {
        if ("action" !== e10.phase) throw new eF();
      }
      var ez = ((G = ez || {}).handleRequest = "BaseServer.handleRequest", G.run = "BaseServer.run", G.pipe = "BaseServer.pipe", G.getStaticHTML = "BaseServer.getStaticHTML", G.render = "BaseServer.render", G.renderToResponseWithComponents = "BaseServer.renderToResponseWithComponents", G.renderToResponse = "BaseServer.renderToResponse", G.renderToHTML = "BaseServer.renderToHTML", G.renderError = "BaseServer.renderError", G.renderErrorToResponse = "BaseServer.renderErrorToResponse", G.renderErrorToHTML = "BaseServer.renderErrorToHTML", G.render404 = "BaseServer.render404", G), eK = ((W = eK || {}).loadDefaultErrorComponents = "LoadComponents.loadDefaultErrorComponents", W.loadComponents = "LoadComponents.loadComponents", W.loadRouteModule = "LoadComponents.loadRouteModule", W), eJ = ((V = eJ || {}).loadModule = "Instrumentation.loadModule", V.register = "Instrumentation.register", V), eX = ((z = eX || {}).getRequestHandler = "NextServer.getRequestHandler", z.getRequestHandlerWithMetadata = "NextServer.getRequestHandlerWithMetadata", z.getServer = "NextServer.getServer", z.getServerRequestHandler = "NextServer.getServerRequestHandler", z.createServer = "createServer.createServer", z), eY = ((K = eY || {}).compression = "NextNodeServer.compression", K.getBuildId = "NextNodeServer.getBuildId", K.createComponentTree = "NextNodeServer.createComponentTree", K.clientComponentLoading = "NextNodeServer.clientComponentLoading", K.getLayoutOrPageModule = "NextNodeServer.getLayoutOrPageModule", K.generateStaticRoutes = "NextNodeServer.generateStaticRoutes", K.generateFsStaticRoutes = "NextNodeServer.generateFsStaticRoutes", K.generatePublicRoutes = "NextNodeServer.generatePublicRoutes", K.generateImageRoutes = "NextNodeServer.generateImageRoutes.route", K.sendRenderResult = "NextNodeServer.sendRenderResult", K.proxyRequest = "NextNodeServer.proxyRequest", K.runApi = "NextNodeServer.runApi", K.render = "NextNodeServer.render", K.renderHTML = "NextNodeServer.renderHTML", K.imageOptimizer = "NextNodeServer.imageOptimizer", K.getPagePath = "NextNodeServer.getPagePath", K.getRoutesManifest = "NextNodeServer.getRoutesManifest", K.findPageComponents = "NextNodeServer.findPageComponents", K.getFontManifest = "NextNodeServer.getFontManifest", K.getServerComponentManifest = "NextNodeServer.getServerComponentManifest", K.getRequestHandler = "NextNodeServer.getRequestHandler", K.renderToHTML = "NextNodeServer.renderToHTML", K.renderError = "NextNodeServer.renderError", K.renderErrorToHTML = "NextNodeServer.renderErrorToHTML", K.render404 = "NextNodeServer.render404", K.startResponse = "NextNodeServer.startResponse", K.route = "route", K.onProxyReq = "onProxyReq", K.apiResolver = "apiResolver", K.internalFetch = "internalFetch", K), eQ = ((J = eQ || {}).startServer = "startServer.startServer", J), eZ = ((X = eZ || {}).getServerSideProps = "Render.getServerSideProps", X.getStaticProps = "Render.getStaticProps", X.renderToString = "Render.renderToString", X.renderDocument = "Render.renderDocument", X.createBodyResult = "Render.createBodyResult", X), e0 = ((Y = e0 || {}).renderToString = "AppRender.renderToString", Y.renderToReadableStream = "AppRender.renderToReadableStream", Y.getBodyResult = "AppRender.getBodyResult", Y.fetch = "AppRender.fetch", Y.waitShellReady = "AppRender.waitShellReady", Y.renderToNodeFizzStream = "AppRender.renderToNodeFizzStream", Y.instantInsights = "AppRender.instantInsights", Y.instantInsightsPrepareValidation = "AppRender.instantInsights.prepareValidation", Y.instantInsightsRunValidation = "AppRender.instantInsights.runValidation", Y), e1 = ((Q = e1 || {}).ensurePage = "DevBundlerService.ensurePage", Q), e2 = ((Z = e2 || {}).executeRoute = "Router.executeRoute", Z), e3 = ((ee = e3 || {}).runHandler = "Node.runHandler", ee), e4 = ((et = e4 || {}).runHandler = "AppRouteRouteHandlers.runHandler", et), e5 = ((er = e5 || {}).loadUserland = "AppRouteRouteModule.loadUserland", er), e6 = ((en = e6 || {}).prepare = "RouteModule.prepare", en.loadManifests = "RouteModule.loadManifests", en), e8 = ((es = e8 || {}).generateMetadata = "ResolveMetadata.generateMetadata", es.generateViewport = "ResolveMetadata.generateViewport", es), e9 = ((ei = e9 || {}).execute = "Middleware.execute", ei), e7 = ((ea = e7 || {}).request = "Next.request", ea);
      let te = /* @__PURE__ */ new Set(["Middleware.execute", "Next.request", "BaseServer.handleRequest", "Render.getServerSideProps", "Render.getStaticProps", "AppRender.fetch", "AppRender.getBodyResult", "LoadComponents.loadRouteModule", "Render.renderDocument", "Node.runHandler", "AppRouteRouteHandlers.runHandler", "AppRouteRouteModule.loadUserland", "RouteModule.prepare", "Instrumentation.loadModule", "Instrumentation.register", "ResolveMetadata.generateMetadata", "ResolveMetadata.generateViewport", "NextNodeServer.createComponentTree", "NextNodeServer.findPageComponents", "NextNodeServer.getLayoutOrPageModule", "NextNodeServer.startResponse", "NextNodeServer.clientComponentLoading"]), tt = /* @__PURE__ */ new Set(["NextNodeServer.findPageComponents", "NextNodeServer.createComponentTree", "NextNodeServer.clientComponentLoading"]);
      function tr(e10) {
        return null !== e10 && "object" == typeof e10 && "then" in e10 && "function" == typeof e10.then;
      }
      let tn = process.env.NEXT_OTEL_PERFORMANCE_PREFIX;
      function ts() {
      }
      /* @__PURE__ */ Symbol.for("@next/local-span-recorder");
      try {
        t = e.r(70406);
      } catch (r10) {
        t = e.r(31387);
      }
      let { context: ti, propagation: ta, trace: to, SpanStatusCode: tl, SpanKind: tc, ROOT_CONTEXT: tu } = t;
      class th extends Error {
        constructor(e10, t10) {
          super(), this.bubble = e10, this.result = t10;
        }
      }
      let td = (e10, t10, r10) => {
        "object" == typeof t10 && null !== t10 && t10 instanceof th && t10.bubble ? e10.setAttribute("next.bubble", true) : (t10 && (e10.recordException(t10), e10.setAttribute("error.type", t10.name)), e10.setStatus({ code: tl.ERROR, message: null == t10 ? void 0 : t10.message })), e10.end(r10);
      }, tp = /* @__PURE__ */ new Map(), tf = t.createContextKey("next.rootSpanId"), tg = 0, tm = { set(e10, t10, r10) {
        e10.push({ key: t10, value: r10 });
      } }, ty = (i = new class e {
        getTracerInstance() {
          return to.getTracer("next.js", "16.4.6");
        }
        isOpenTelemetryEnabled() {
          var e10, t10;
          let r10 = to.getSpan(ti.active());
          if (null == r10 ? void 0 : r10.isRecording()) return true;
          let n10 = to.getTracerProvider();
          return !("getDelegate" in n10) || (null == n10.getDelegate || null == (t10 = n10.getDelegate.call(n10)) || null == (e10 = t10.constructor) ? void 0 : e10.name) !== "NoopTracerProvider";
        }
        getContext() {
          return ti;
        }
        getTracePropagationData() {
          let e10 = ti.active(), t10 = [];
          return ta.inject(e10, t10, tm), t10;
        }
        getTraceContextHeaders() {
          let e10 = ti.active();
          if (!to.getSpanContext(e10) || !this.isOpenTelemetryEnabled()) return;
          let t10 = {};
          ta.inject(e10, t10);
          let { traceparent: r10, tracestate: n10 } = t10;
          if (r10) return { traceparent: r10, tracestate: n10 };
        }
        hasActiveSpanContext() {
          let e10 = to.getSpanContext(ti.active());
          return !!(e10 && to.isSpanContextValid(e10));
        }
        getActiveScopeSpan() {
          let e10 = ts(), t10 = null == e10 ? void 0 : e10.getActiveLocalSpan();
          return t10 && (null == e10 ? void 0 : e10.isOpenTelemetryIsolatedSpan(t10)) ? t10 : to.getSpan(ti.active());
        }
        withPropagatedContext(e10, t10, r10, n10 = false) {
          let s10 = ti.active();
          if (!tn && !this.isOpenTelemetryEnabled() && !to.getSpanContext(s10)) return t10();
          if (n10) {
            let n11 = ta.extract(tu, e10, r10);
            if (to.getSpanContext(n11)) return ti.with(n11, t10);
            let i11 = ta.extract(s10, e10, r10);
            return ti.with(i11, t10);
          }
          if (to.getSpanContext(s10)) return t10();
          let i10 = ta.extract(s10, e10, r10);
          return ti.with(i10, t10);
        }
        trace(...e10) {
          let [t10, r10, n10] = e10, s10 = !!tn || this.isOpenTelemetryEnabled(), i10 = ts(), a2 = (null == i10 ? void 0 : i10.isLocalSpanRecordingEnabled()) ?? false;
          if (!s10 && !a2) return "function" == typeof r10 ? r10() : n10();
          let { fn: o2, options: l2 } = "function" == typeof r10 ? { fn: r10, options: {} } : { fn: n10, options: { ...r10 } }, c2 = l2.spanName ?? t10, u2 = l2.parentSpan ?? this.getActiveScopeSpan(), h2 = u2 && (null == i10 ? void 0 : i10.isOpenTelemetryIsolatedSpan(u2)) ? u2 : void 0, d2 = !h2 && (te.has(t10) || "1" === process.env.NEXT_OTEL_VERBOSE);
          if (!(d2 || (null == i10 ? void 0 : i10.isRequestInsightsEnabled())) || l2.hideSpan) return o2();
          let p2 = h2 ? ti.active() : this.getSpanContext(u2);
          p2 || (p2 = (null == ti ? void 0 : ti.active()) ?? tu);
          let f2 = p2.getValue(tf), g2 = "number" != typeof f2 || !tp.has(f2), m2 = tg++;
          return l2.attributes = { "next.span_category": "nextjs", "next.span_name": c2, "next.span_type": t10, ...l2.attributes }, ti.with(p2.setValue(tf, m2), () => this.runWithActiveSpan(c2, l2, p2, s10 && d2, a2, h2, (e11) => {
            let r11;
            tn && t10 && tt.has(t10) && (r11 = "performance" in globalThis && "measure" in performance ? globalThis.performance.now() : void 0);
            let n11 = false, s11 = () => {
              !n11 && (n11 = true, tp.delete(m2), r11 && performance.measure(`${tn}:next-${(t10.split(".").pop() || "").replace(/[A-Z]/g, (e12) => "-" + e12.toLowerCase())}`, { start: r11, end: performance.now() }));
            };
            if (g2 && tp.set(m2, new Map(Object.entries(l2.attributes ?? {}))), o2.length > 1) try {
              return o2(e11, (t11) => {
                t11 ? td(e11, t11, l2.endTime) : e11.end(l2.endTime);
              });
            } catch (t11) {
              throw td(e11, t11, l2.endTime), t11;
            } finally {
              s11();
            }
            try {
              let t11 = o2(e11);
              if (tr(t11)) return t11.then((t12) => (e11.end(l2.endTime), t12)).catch((t12) => {
                throw td(e11, t12, l2.endTime), t12;
              }).finally(s11);
              return e11.end(l2.endTime), s11(), t11;
            } catch (t11) {
              throw td(e11, t11, l2.endTime), s11(), t11;
            }
          }));
        }
        runWithActiveSpan(e10, t10, r10, n10, s10, i10, a2) {
          if (n10) return this.getTracerInstance().startActiveSpan(e10, t10, (n11) => a2(s10 ? this.createLocalRecordingSpan(e10, t10, r10, n11, i10) : n11));
          let o2 = this.createLocalRecordingSpan(e10, t10, r10, void 0, i10), l2 = ts();
          return l2.withLocalSpan(o2, () => l2.isOpenTelemetryIsolatedSpan(o2) ? a2(o2) : ti.with(to.setSpan(ti.active(), o2), a2, void 0, o2));
        }
        createLocalRecordingSpan(e10, t10, r10, n10, s10) {
          let i10 = (null == s10 ? void 0 : s10.spanContext()) ?? to.getSpanContext(r10), a2 = null == n10 ? void 0 : n10.spanContext();
          return ts().createLocalSpan({ name: e10, attributes: t10.attributes, links: t10.links, startTime: t10.startTime, delegateSpan: n10, traceId: (null == a2 ? void 0 : a2.traceId) ?? (null == i10 ? void 0 : i10.traceId), spanId: null == a2 ? void 0 : a2.spanId, parentSpanId: null == i10 ? void 0 : i10.spanId, isolateOpenTelemetry: void 0 !== s10 });
        }
        wrap(...e10) {
          let t10 = this, [r10, n10, s10] = 3 === e10.length ? e10 : [e10[0], {}, e10[1]];
          return te.has(r10) || "1" === process.env.NEXT_OTEL_VERBOSE ? function() {
            let e11 = n10;
            "function" == typeof e11 && "function" == typeof s10 && (e11 = e11.apply(this, arguments));
            let i10 = arguments.length - 1, a2 = arguments[i10];
            if ("function" != typeof a2) return t10.trace(r10, e11, () => s10.apply(this, arguments));
            {
              let n11 = t10.getContext().bind(ti.active(), a2);
              return t10.trace(r10, e11, (e12, t11) => (arguments[i10] = function(e13) {
                return null == t11 || t11(e13), n11.apply(this, arguments);
              }, s10.apply(this, arguments)));
            }
          } : s10;
        }
        startSpan(...e10) {
          let [t10, r10] = e10, n10 = r10 ? { ...r10, attributes: { "next.span_category": "nextjs", ...r10.attributes } } : { attributes: { "next.span_category": "nextjs" } }, s10 = ts(), i10 = n10.parentSpan ?? this.getActiveScopeSpan(), a2 = i10 && (null == s10 ? void 0 : s10.isOpenTelemetryIsolatedSpan(i10)) ? i10 : void 0, o2 = (a2 ? void 0 : this.getSpanContext(i10)) ?? ti.active();
          if (!(null == s10 ? void 0 : s10.isLocalSpanRecordingEnabled())) return this.getTracerInstance().startSpan(t10, n10, o2);
          let l2 = !a2 && this.isOpenTelemetryEnabled() ? this.getTracerInstance().startSpan(t10, n10, o2) : void 0;
          return this.createLocalRecordingSpan(t10, n10, o2, l2, a2);
        }
        getSpanContext(e10) {
          return e10 ? to.setSpan(ti.active(), e10) : void 0;
        }
        getRootSpanAttributes() {
          let e10 = ti.active().getValue(tf);
          return tp.get(e10);
        }
        setRootSpanAttribute(e10, t10) {
          let r10 = ti.active().getValue(tf), n10 = tp.get(r10);
          n10 && !n10.has(e10) && n10.set(e10, t10);
        }
        withSpan(e10, t10) {
          let r10 = ts();
          return (null == r10 ? void 0 : r10.isLocalRecordingSpan(e10)) ? r10.withLocalSpan(e10, () => r10.isOpenTelemetryIsolatedSpan(e10) ? t10() : ti.with(to.setSpan(ti.active(), e10), t10)) : ti.with(to.setSpan(ti.active(), e10), t10);
        }
      }(), () => i), tb = "__prerender_bypass";
      /* @__PURE__ */ Symbol("__next_preview_data"), Symbol(tb);
      class tv {
        constructor(e10, t10, r10, n10) {
          var s10;
          let i10 = e10 && (function(e11, t11) {
            if ("function" == typeof e11.get) {
              let r11 = eq.from(e11);
              return { isOnDemandRevalidate: r11.get(f) === t11.previewModeId, revalidateOnlyGenerated: r11.has(g) };
            }
            return { isOnDemandRevalidate: e11[f] === t11.previewModeId, revalidateOnlyGenerated: e11.hasOwnProperty(g) };
          })(t10, e10).isOnDemandRevalidate, a2 = null == (s10 = r10.get(tb)) ? void 0 : s10.value;
          this._isEnabled = !!(!i10 && a2 && e10 && a2 === e10.previewModeId), this._previewModeId = null == e10 ? void 0 : e10.previewModeId, this._mutableCookies = n10;
        }
        get isEnabled() {
          return this._isEnabled;
        }
        enable() {
          if (!this._previewModeId) throw Error("Invariant: previewProps missing previewModeId this should never happen");
          this._mutableCookies.set({ name: tb, value: this._previewModeId, httpOnly: true, sameSite: "none", secure: true, path: "/" }), this._isEnabled = true;
        }
        disable() {
          this._mutableCookies.set({ name: tb, value: "", httpOnly: true, sameSite: "none", secure: true, path: "/", expires: /* @__PURE__ */ new Date(0) }), this._isEnabled = false;
        }
      }
      let tw = new Set([...e$, "x-nextjs-request-id", "x-nextjs-html-request-id"].map((e10) => e10.toLowerCase()));
      function t_(e10, t10) {
        if ("x-middleware-set-cookie" in e10 && "string" == typeof e10["x-middleware-set-cookie"]) {
          let r10 = e10["x-middleware-set-cookie"], n10 = new Headers();
          for (let e11 of T(r10)) n10.append("set-cookie", e11);
          for (let e11 of new eT.ResponseCookies(n10).getAll()) t10.set(e11);
        }
      }
      var tS = e.i(32319), tE = e.i(47413);
      class tk extends Error {
        constructor(e10, t10) {
          super(`Invariant: ${e10.endsWith(".") ? e10 : e10 + "."} This is a bug in Next.js.`, t10), this.name = "InvariantError";
        }
      }
      var tT = e.i(51187);
      function tR() {
      }
      new TextEncoder();
      let tP = new TextEncoder();
      function tx(e10) {
        return new ReadableStream({ start(t10) {
          t10.enqueue(tP.encode(e10)), t10.close();
        } });
      }
      function tA(e10) {
        return new ReadableStream({ start(t10) {
          t10.enqueue(e10), t10.close();
        } });
      }
      async function tO(e10, t10) {
        let r10 = new TextDecoder("utf-8", { fatal: true }), n10 = "";
        for await (let s10 of e10) {
          if (null == t10 ? void 0 : t10.aborted) return n10;
          n10 += r10.decode(s10, { stream: true });
        }
        return n10 + r10.decode();
      }
      process.env.NEXT_PRIVATE_DEBUG_CACHE, /* @__PURE__ */ Symbol.for("@next/cache-handlers");
      let tC = /* @__PURE__ */ Symbol.for("@next/cache-handlers-map"), tI = /* @__PURE__ */ Symbol.for("@next/cache-handlers-set");
      /* @__PURE__ */ Symbol.for("@next/custom-cache-handlers-registration"), /* @__PURE__ */ Symbol.for("@next/cache-handlers-private"), /* @__PURE__ */ Symbol.for("@next/cache-handlers-built-in"), /* @__PURE__ */ Symbol.for("@next/cache-handlers-dev-fronts"), /* @__PURE__ */ Symbol.for("@next/cache-handlers-dev-tiered"), /* @__PURE__ */ Symbol.for("@next/cache-handlers-memory-disabled");
      let tN = globalThis;
      function tj() {
        let e10 = tN[tC];
        if (e10) return e10.entries();
      }
      async function t$(e10, t10) {
        if (!e10) return t10();
        let r10 = tL(e10);
        try {
          return await t10();
        } finally {
          var n10, s10, i10, a2;
          let t11, o2, l2, c2, u2 = (n10 = r10, s10 = tL(e10), t11 = new Map(n10.pendingRevalidatedTags.map((e11) => {
            let t12 = "object" == typeof e11.profile ? JSON.stringify(e11.profile) : e11.profile || "";
            return [`${e11.tag}:${t12}`, e11.revalidatedAt];
          })), o2 = new Set(n10.pendingRevalidateWrites), { pendingRevalidatedTags: s10.pendingRevalidatedTags.filter((e11) => {
            let r11 = "object" == typeof e11.profile ? JSON.stringify(e11.profile) : e11.profile || "", n11 = t11.get(`${e11.tag}:${r11}`);
            return void 0 === n11 || e11.revalidatedAt > n11;
          }), pendingRevalidates: Object.fromEntries(Object.entries(s10.pendingRevalidates).filter(([e11]) => !(e11 in n10.pendingRevalidates))), pendingRevalidateWrites: s10.pendingRevalidateWrites.filter((e11) => !o2.has(e11)) });
          await (i10 = e10, l2 = [], (c2 = (null == (a2 = u2) ? void 0 : a2.pendingRevalidatedTags) ?? i10.pendingRevalidatedTags ?? []).length > 0 && l2.push(tD(c2, i10.incrementalCache, i10)), l2.push(...Object.values((null == a2 ? void 0 : a2.pendingRevalidates) ?? i10.pendingRevalidates ?? {})), l2.push(...(null == a2 ? void 0 : a2.pendingRevalidateWrites) ?? i10.pendingRevalidateWrites ?? []), 0 !== l2.length && Promise.all(l2).then(() => void 0));
        }
      }
      function tL(e10) {
        return { pendingRevalidatedTags: e10.pendingRevalidatedTags ? e10.pendingRevalidatedTags.map((e11) => ({ ...e11 })) : [], pendingRevalidates: { ...e10.pendingRevalidates }, pendingRevalidateWrites: e10.pendingRevalidateWrites ? [...e10.pendingRevalidateWrites] : [] };
      }
      async function tD(e10, t10, r10) {
        if (0 === e10.length) return;
        let n10 = (function() {
          let e11 = tN[tI];
          if (e11) return Array.from(e11);
        })() ?? [], s10 = [], i10 = /* @__PURE__ */ new Map();
        for (let t11 of e10) {
          let e11, r11 = t11.profile;
          for (let [t12] of i10) if ("string" == typeof t12 && "string" == typeof r11 && t12 === r11 || "object" == typeof t12 && "object" == typeof r11 && JSON.stringify(t12) === JSON.stringify(r11) || t12 === r11) {
            e11 = t12;
            break;
          }
          let n11 = e11 || r11;
          i10.has(n11) || i10.set(n11, []), i10.get(n11).push(t11.tag);
        }
        for (let [e11, a2] of i10) {
          let i11;
          if (e11) {
            let t11;
            if ("object" == typeof e11) t11 = e11;
            else if ("string" == typeof e11 && !(t11 = null == r10 ? void 0 : r10.cacheLifeProfiles[e11])) throw Error(`Invalid profile provided "${e11}" must be configured under cacheLife in next.config or be "max"`);
            t11 && (i11 = { expire: t11.expire });
          }
          for (let t11 of n10) e11 ? s10.push(null == t11.updateTags ? void 0 : t11.updateTags.call(t11, a2, i11)) : s10.push(null == t11.updateTags ? void 0 : t11.updateTags.call(t11, a2));
          t10 && s10.push(t10.revalidateTag(a2, i11));
        }
        await Promise.all(s10);
      }
      let tU = Error("Invariant: AsyncLocalStorage accessed in runtime where it is not available");
      class tM {
        disable() {
          throw tU;
        }
        getStore() {
        }
        run() {
          throw tU;
        }
        exit() {
          throw tU;
        }
        enterWith() {
          throw tU;
        }
        static bind(e10) {
          return e10;
        }
      }
      let tq = "u" > typeof globalThis && globalThis.AsyncLocalStorage;
      var tB = e.i(24725);
      class tF {
        constructor({ waitUntil: e10, onClose: t10, onTaskError: r10 }) {
          this.isRequestClosed = false, this.initialOnCloseError = null, this.workUnitStores = /* @__PURE__ */ new Set(), this.waitUntil = e10, this.onClose = t10, this.onTaskError = r10, this.callbackQueue = new tE.default(), this.callbackQueue.pause();
          try {
            t10(() => {
              for (let e11 of (this.isRequestClosed = true, this.workUnitStores)) e11.phase = "after";
            });
          } catch (e11) {
            this.initialOnCloseError = { error: e11 };
          }
        }
        after(e10, t10) {
          if (this.initialOnCloseError) throw new tk("An onClose call failed, which means after() can't work correctly.", { cause: this.initialOnCloseError.error });
          if (this.workUnitStores.add(t10), tr(e10)) this.addThenable(e10);
          else if ("function" == typeof e10) this.addCallback(e10, t10);
          else throw Error("`after()`: Argument must be a promise or a function");
        }
        addThenable(e10) {
          this.waitUntil || tH(), this.waitUntil(new Promise((t10) => {
            e10.then(() => {
              t10();
            }, (e11) => {
              t10(), this.reportTaskError("promise", e11);
            });
          }));
        }
        addCallback(e10, t10) {
          var r10;
          this.waitUntil || tH();
          let n10 = tB.afterTaskAsyncStorage.getStore(), s10 = n10 ? n10.rootTaskSpawnPhase : t10.phase;
          this.runCallbacksOnClosePromise || (this.runCallbacksOnClosePromise = this.runCallbacksOnClose(), this.waitUntil(this.runCallbacksOnClosePromise));
          let i10 = (r10 = async () => {
            try {
              await tB.afterTaskAsyncStorage.run({ rootTaskSpawnPhase: s10 }, () => e10());
            } catch (e11) {
              this.reportTaskError("function", e11);
            }
          }, tq ? tq.bind(r10) : tM.bind(r10));
          this.callbackQueue.add(i10);
        }
        async runCallbacksOnClose() {
          return this.isRequestClosed ? await new Promise((e10) => {
            setImmediate(e10);
          }) : await new Promise((e10) => this.onClose(e10)), this.runCallbacks();
        }
        async runCallbacks() {
          if (0 === this.callbackQueue.size) return;
          let e10 = eB.workAsyncStorage.getStore();
          if (!e10) throw new tk("Missing workStore in AfterContext.runCallbacks");
          return t$(e10, () => (this.callbackQueue.start(), this.callbackQueue.onIdle()));
        }
        reportTaskError(e10, t10) {
          if (console.error("promise" === e10 ? "A promise passed to `after()` rejected:" : "An error occurred in a function passed to `after()`:", t10), this.onTaskError) try {
            null == this.onTaskError || this.onTaskError.call(this, t10);
          } catch (e11) {
            console.error(new tk("`onTaskError` threw while handling an error thrown from an `after` task", { cause: e11 }));
          }
        }
      }
      function tH() {
        throw Error("`after()` will not work correctly, because `waitUntil` is not available in the current environment.");
      }
      function tG(e10) {
        let t10, r10 = { then: (n10, s10) => (t10 || (t10 = Promise.resolve(e10())), t10.then((e11) => {
          r10.value = e11;
        }).catch(() => {
        }), t10.then(n10, s10)) };
        return r10;
      }
      class tW {
        onClose(e10) {
          if (this.isClosed) throw Error("Cannot subscribe to a closed CloseController");
          this.target.addEventListener("close", e10), this.listeners++;
        }
        dispatchClose() {
          if (this.isClosed) throw Error("Cannot close a CloseController multiple times");
          this.listeners > 0 && this.target.dispatchEvent(new Event("close")), this.isClosed = true;
        }
        constructor() {
          this.target = new EventTarget(), this.listeners = 0, this.isClosed = false;
        }
      }
      let tV = "x-middleware-override-headers", tz = "x-middleware-request-";
      function tK(e10) {
        let [, t10, r10] = (null == e10 ? void 0 : e10.toLowerCase().split("-")) ?? [];
        return t10 && r10 ? `${t10}-${r10}` : void 0;
      }
      function tJ(e10) {
        return "traceparent" === e10 || "tracestate" === e10;
      }
      function tX(e10, t10, r10) {
        e10.set(tz + "traceparent", r10.traceparent), t10.push("traceparent"), r10.tracestate ? (e10.set(tz + "tracestate", r10.tracestate), t10.push("tracestate")) : e10.delete(tz + "tracestate"), e10.set(tV, t10.join(","));
      }
      function tY() {
        return { previewModeId: process.env.__NEXT_PREVIEW_MODE_ID || "", previewModeSigningKey: process.env.__NEXT_PREVIEW_MODE_SIGNING_KEY || "", previewModeEncryptionKey: process.env.__NEXT_PREVIEW_MODE_ENCRYPTION_KEY || "" };
      }
      let tQ = /* @__PURE__ */ Symbol.for("@next/request-context"), tZ = /[^\t\x20-\x7e]/, t0 = /[^\t\x20-\x7e]+/g;
      function t1(e10) {
        return tZ.test(e10) ? e10.replace(t0, (e11) => encodeURIComponent(e11)) : e10;
      }
      async function t2(e10, t10, r10) {
        let n10 = /* @__PURE__ */ new Set();
        for (let t11 of ((e11) => {
          let t12 = ["/layout"];
          if (e11.startsWith("/")) {
            let r11 = e11.indexOf("/", 1);
            for (; ; ) {
              -1 === r11 && (r11 = e11.length);
              let n11 = e11.slice(0, r11);
              if (n11 && (n11.endsWith("/page") || n11.endsWith("/route") || (n11 = `${n11}${!n11.endsWith("/") ? "/" : ""}layout`), t12.push(n11)), r11 === e11.length) break;
              r11 = e11.indexOf("/", r11 + 1);
            }
          }
          return t12;
        })(e10)) t11 = t1(`${E}${t11}`), n10.add(t11);
        if (t10 && (!r10 || 0 === r10.size)) {
          let e11 = t1(`${E}${t10}`);
          n10.add(e11);
        }
        n10.has(`${E}/`) && n10.add(`${E}/index`), n10.has(`${E}/index`) && n10.add(`${E}/`);
        let s10 = Array.from(n10);
        return { tags: s10, expirationsByCacheKind: (function(e11) {
          let t11 = /* @__PURE__ */ new Map(), r11 = tj();
          if (r11) for (let [n11, s11] of r11) "getExpiration" in s11 && t11.set(n11, tG(async () => s11.getExpiration(e11)));
          return t11;
        })(s10) };
      }
      let t3 = /* @__PURE__ */ Symbol.for("NextInternalRequestMeta"), t4 = { get default() {
        throw new tk("Proxy does not support `use cache`, so reading its `default` cacheLife profile is unexpected.");
      } };
      class t5 extends eP {
        constructor(e10) {
          super(e10.input, e10.init), this.sourcePage = e10.page;
        }
        get request() {
          throw new h({ page: this.sourcePage });
        }
        respondWith() {
          throw new h({ page: this.sourcePage });
        }
        waitUntil() {
          throw new h({ page: this.sourcePage });
        }
      }
      let t6 = { keys: (e10) => Array.from(e10.keys()), get: (e10, t10) => e10.get(t10) ?? void 0 }, t8 = (e10, t10) => ty().withPropagatedContext(e10.headers, t10, t6), t9 = false;
      async function t7(t10) {
        var r10, n10, s10, i10, a2, o2;
        let c2, h2, d2, p2, f2, g2, m2;
        !(function() {
          if (!t9 && (t9 = true, "true" === process.env.NEXT_PRIVATE_TEST_PROXY)) {
            let { interceptTestApis: t11, wrapRequestHandler: r11 } = e.r(76532);
            t11(), t8 = r11(t8);
          }
        })(), await (!u && (u = l()), u);
        let y2 = void 0 !== globalThis.__BUILD_MANIFEST;
        t10.request.url = t10.request.url.replace(/\.rsc($|\?)/, "$1");
        let b2 = t10.bypassNextUrl ? new URL(t10.request.url) : new H(t10.request.url, { headers: t10.request.headers, nextConfig: t10.request.nextConfig });
        for (let e10 of [...b2.searchParams.keys()]) {
          let t11 = b2.searchParams.getAll(e10), r11 = (function(e11) {
            for (let t12 of ["nxtP", "nxtI"]) if (e11 !== t12 && e11.startsWith(t12)) return e11.substring(t12.length);
            return null;
          })(e10);
          if (r11) {
            for (let e11 of (b2.searchParams.delete(r11), t11)) b2.searchParams.append(r11, e11);
            b2.searchParams.delete(e10);
          }
        }
        let v2 = process.env.__NEXT_BUILD_ID || "";
        "buildId" in b2 && (v2 = b2.buildId || "", b2.buildId = "");
        let w2 = (function(e10) {
          let t11 = new Headers();
          for (let [r11, n11] of Object.entries(e10)) for (let e11 of Array.isArray(n11) ? n11 : [n11]) void 0 !== e11 && ("number" == typeof e11 && (e11 = e11.toString()), t11.append(r11, e11));
          return t11;
        })(t10.request.headers), _2 = w2.has("x-nextjs-data"), S2 = "1" === w2.get("rsc");
        _2 && "/index" === b2.pathname && (b2.pathname = "/");
        let E2 = /* @__PURE__ */ new Map();
        if (!y2) for (let e10 of e$) {
          let t11 = w2.get(e10);
          null !== t11 && (E2.set(e10, t11), w2.delete(e10));
        }
        let k2 = b2.searchParams.get(eL), T2 = new t5({ page: t10.page, input: ((g2 = (f2 = "string" == typeof b2) ? new URL(b2) : b2).searchParams.delete(eL), f2 ? g2.toString() : g2).toString(), init: { body: t10.request.body, headers: w2, method: t10.request.method, nextConfig: t10.request.nextConfig, signal: t10.request.signal } });
        t10.request.requestMeta && (a2 = t10.request.requestMeta, T2[t3] = a2), _2 && Object.defineProperty(T2, "__isData", { enumerable: false, value: true }), !globalThis.__incrementalCacheShared && t10.IncrementalCache && (globalThis.__incrementalCache = new t10.IncrementalCache({ CurCacheHandler: t10.incrementalCacheHandler, minimalMode: true, fetchCacheKeyPrefix: "", dev: false, requestHeaders: t10.request.headers, previewProps: tY(), prerenderManifest: { version: -1, routes: {}, dynamicRoutes: {}, notFoundRoutes: [], preview: tY() } }));
        let R2 = t10.request.waitUntil ?? (null == (r10 = null == (m2 = globalThis[tQ]) ? void 0 : m2.get()) ? void 0 : r10.waitUntil), P2 = new I({ request: T2, page: t10.page, context: R2 ? { waitUntil: R2 } : void 0 }), x2 = "/middleware" === (o2 = t10.page) || "/src/middleware" === o2 || "/proxy" === o2 || "/src/proxy" === o2;
        if ((c2 = await t8(T2, () => {
          if (x2) {
            let e10 = P2.waitUntil.bind(P2), r11 = new tW(), n11 = ty(), s11 = () => {
              let s12 = new Headers(T2.headers);
              return (d2 = (function(e11, t11) {
                if (!t11) return;
                let r12 = e11.get("traceparent"), n12 = tK(r12);
                if (r12 && n12 && n12 === tK(t11.traceparent)) {
                  let t12 = e11.get("tracestate");
                  return t12 ? { traceparent: r12, tracestate: t12 } : { traceparent: r12, tracestate: void 0 };
                }
                return t11;
              })(s12, n11.getTraceContextHeaders())) && (p2 = s12), n11.trace(e9.execute, { spanName: `middleware ${T2.method}`, startTime: t10.emitInstrumentationSpans ? t10.requestStartTime : void 0, attributes: { "http.target": T2.nextUrl.pathname, "http.method": T2.method } }, async () => {
                null == t10.emitInstrumentationSpans || t10.emitInstrumentationSpans.call(t10);
                try {
                  var n12, s13, i11, a3, o3, l2;
                  let c3 = tY(), u2 = await t2("/", T2.nextUrl.pathname, null), d3 = (i11 = T2.nextUrl, a3 = (e11) => {
                    h2 = e11;
                  }, o3 = void 0, (function(e11) {
                    let { phase: t11, headers: r12, onUpdateCookies: n13, url: s14, rootParams: i12, implicitTags: a4, resumeDataCache: o4, previewProps: l3, isHmrRefresh: c4, serverComponentsHmrCache: u3, hmrRefreshHash: h3, stagedFallbackParams: d4 } = e11, p4 = {};
                    return { type: "request", phase: t11, implicitTags: a4, url: { pathname: s14.pathname, search: s14.search ?? "" }, rootParams: i12, get headers() {
                      return p4.headers || (p4.headers = eq.seal(eq.from(r12), tw)), p4.headers;
                    }, get cookies() {
                      if (!p4.cookies) {
                        let e12 = new eT.RequestCookies(eq.from(r12));
                        t_(r12, e12), p4.cookies = eH.seal(e12);
                      }
                      return p4.cookies;
                    }, set cookies(e12) {
                      p4.cookies = e12;
                    }, get mutableCookies() {
                      if (!p4.mutableCookies) {
                        let e12, t12 = (e12 = new eT.RequestCookies(eq.from(r12)), eW.wrap(e12, n13));
                        t_(r12, t12), p4.mutableCookies = t12;
                      }
                      return p4.mutableCookies;
                    }, get userspaceMutableCookies() {
                      if (!p4.userspaceMutableCookies) {
                        var e12;
                        let t12;
                        e12 = this, p4.userspaceMutableCookies = t12 = new Proxy(e12.mutableCookies, { get(r13, n14, s15) {
                          switch (n14) {
                            case "delete":
                              return function(...n15) {
                                return eV(e12, "cookies().delete"), r13.delete(...n15), t12;
                              };
                            case "set":
                              return function(...n15) {
                                return eV(e12, "cookies().set"), r13.set(...n15), t12;
                              };
                            default:
                              return ex.get(r13, n14, s15);
                          }
                        } });
                      }
                      return p4.userspaceMutableCookies;
                    }, get draftMode() {
                      return p4.draftMode || (p4.draftMode = new tv(l3, r12, this.cookies, this.mutableCookies)), p4.draftMode;
                    }, resumeDataCache: o4 ?? null, isHmrRefresh: c4, serverComponentsHmrCache: u3 || globalThis.__serverComponentsHmrCache, hmrRefreshHash: h3, stagedFallbackParams: d4, usedDynamic: false };
                  })({ phase: "action", headers: T2.headers, onUpdateCookies: a3, url: i11, rootParams: {}, implicitTags: u2, resumeDataCache: null, previewProps: c3, isHmrRefresh: false, serverComponentsHmrCache: void 0, hmrRefreshHash: o3, stagedFallbackParams: null })), p3 = (l2 = { page: "/", renderOpts: { cacheLifeProfiles: t4, staticPageGenerationTimeout: 0, cacheComponents: false, validationLevel: "warning", experimental: { isRoutePPREnabled: false, authInterrupts: !!(null == (s13 = t10.request.nextConfig) || null == (n12 = s13.experimental) ? void 0 : n12.authInterrupts), useCacheTimeout: 0, durableUseCacheEntries: false }, waitUntil: e10, onClose: r11.onClose.bind(r11), onAfterTaskError: void 0 }, isPrefetchRequest: "1" === T2.headers.get(ej), buildId: v2 ?? "", deploymentId: false, previouslyRevalidatedTags: [] }, (function({ page: e11, renderOpts: t11, isPrefetchRequest: r12, buildId: n13, deploymentId: s14, previouslyRevalidatedTags: i12, nonce: a4 }, o4) {
                    let l3 = { page: e11, route: eU(e11), incrementalCache: t11.incrementalCache || globalThis.__incrementalCache, cacheLifeProfiles: t11.cacheLifeProfiles, useCacheTimeout: t11.experimental.useCacheTimeout, durableUseCacheEntries: t11.experimental.durableUseCacheEntries, staticPageGenerationTimeout: t11.staticPageGenerationTimeout, isBuildTimePrerendering: t11.isBuildTimePrerendering, fetchCache: t11.fetchCache, isOnDemandRevalidate: t11.isOnDemandRevalidate, requestId: void 0, htmlRequestId: void 0, isDraftMode: t11.isDraftMode, isPrefetchRequest: r12, buildId: n13, deploymentId: s14, reactLoadableManifest: (null == t11 ? void 0 : t11.reactLoadableManifest) || {}, assetPrefix: (null == t11 ? void 0 : t11.assetPrefix) || "", nonce: a4, afterContext: (function(e12) {
                      let { waitUntil: t12, onClose: r13, onAfterTaskError: n14 } = e12;
                      return new tF({ waitUntil: t12, onClose: r13, onTaskError: n14 });
                    })(t11), cacheComponentsEnabled: t11.cacheComponents, validationLevel: t11.validationLevel, previouslyRevalidatedTags: i12, requestStartTime: performance.timeOrigin + performance.now(), refreshTagsByCacheKind: (function() {
                      let e12 = /* @__PURE__ */ new Map(), t12 = tj();
                      if (t12) for (let [r13, n14] of t12) "refreshTags" in n14 && e12.set(r13, tG(async () => n14.refreshTags()));
                      return e12;
                    })(), runInCleanSnapshot: tq ? tq.snapshot() : function(e12, ...t12) {
                      return e12(...t12);
                    }, shouldTrackFetchMetrics: o4, clientComponentLoadTracker: void 0, reactServerErrorsByDigest: /* @__PURE__ */ new Map() };
                    return t11.store = l3, l3;
                  })(l2, false));
                  return await eB.workAsyncStorage.run(p3, () => tS.workUnitAsyncStorage.run(d3, t10.handler, T2, P2));
                } finally {
                  setTimeout(() => {
                    r11.dispatchClose();
                  }, 0);
                }
              });
            };
            return n11.isOpenTelemetryEnabled() && !n11.hasActiveSpanContext() ? n11.trace(e7.request, { spanName: T2.method, kind: tc.SERVER, startTime: t10.requestStartTime, attributes: { "http.target": T2.nextUrl.pathname, "http.method": T2.method } }, s11) : s11();
          }
          return t10.handler(T2, P2);
        })) && !(c2 instanceof Response)) throw TypeError("Expected an instance of Response to be returned");
        c2 && !x2 && c2.headers.has("x-middleware-set-cookie") && (c2 = new Response(c2.body, c2)).headers.delete("x-middleware-set-cookie"), c2 && h2 && c2.headers.set("set-cookie", h2);
        let A2 = null == c2 ? void 0 : c2.headers.get("x-middleware-rewrite");
        if (c2 && A2 && (S2 || !y2)) {
          let e10 = new H(A2, { forceLocale: true, headers: t10.request.headers, nextConfig: t10.request.nextConfig });
          y2 || e10.host !== T2.nextUrl.host || (e10.buildId = v2 || e10.buildId, c2.headers.set("x-middleware-rewrite", String(e10)));
          let { url: r11, isRelative: a3 } = eN(e10.toString(), b2.toString());
          !y2 && _2 && c2.headers.set("x-nextjs-rewrite", r11);
          let o3 = !a3 && (null == (i10 = t10.request.nextConfig) || null == (s10 = i10.experimental) || null == (n10 = s10.clientParamParsingOrigins) ? void 0 : n10.some((t11) => new RegExp(t11).test(e10.origin)));
          S2 && (a3 || o3) && (b2.pathname !== e10.pathname && c2.headers.set("x-nextjs-rewritten-path", e10.pathname), b2.search !== e10.search && c2.headers.set("x-nextjs-rewritten-query", e10.search.slice(1)));
        }
        if (c2 && A2 && S2 && k2) {
          let e10 = new URL(A2);
          e10.searchParams.has(eL) || (e10.searchParams.set(eL, k2), c2.headers.set("x-middleware-rewrite", e10.toString()));
        }
        let C2 = null == c2 ? void 0 : c2.headers.get("Location");
        if (c2 && C2 && !y2) {
          let e10 = new H(C2, { forceLocale: false, headers: t10.request.headers, nextConfig: t10.request.nextConfig });
          c2 = new Response(c2.body, c2), e10.host === b2.host && (e10.buildId = v2 || e10.buildId, c2.headers.set("Location", eN(e10, b2).url)), _2 && (c2.headers.delete("Location"), c2.headers.set("x-nextjs-redirect", eN(e10.toString(), b2.toString()).url));
        }
        let N2 = c2 || eI.next();
        p2 && (function(e10, t11, r11) {
          if (!r11 || !e10.has("x-middleware-next") && !e10.has("x-middleware-rewrite")) return;
          let n11 = e10.get(tV);
          if (!n11) {
            if (t11.get("traceparent") === r11.traceparent && t11.get("tracestate") === (r11.tracestate ?? null)) return;
            let n12 = [];
            for (let [r12, s12] of t11) tJ(r12) || (e10.set(tz + r12, s12), n12.push(r12));
            tX(e10, n12, r11);
            return;
          }
          let s11 = n11.split(",").map((e11) => e11.trim()).filter(Boolean);
          s11.includes("traceparent") && e10.get(tz + "traceparent") !== t11.get("traceparent") || tX(e10, s11.filter((e11) => !tJ(e11)), r11);
        })(N2.headers, p2, d2);
        let j2 = N2.headers.get("x-middleware-override-headers"), $2 = [];
        if (j2) {
          for (let [e10, t11] of E2) N2.headers.set(`x-middleware-request-${e10}`, t11), $2.push(e10);
          $2.length > 0 && N2.headers.set("x-middleware-override-headers", j2 + "," + $2.join(","));
        }
        return { response: N2, waitUntil: ("internal" === P2[O].kind ? Promise.all(P2[O].promises).then(() => {
        }) : void 0) ?? Promise.resolve(), fetchMetrics: T2.fetchMetrics };
      }
      let re = ["(..)(..)", "(.)", "(..)", "(...)"], rt = /\/[^/]*\[[^/]+\][^/]*(?=\/|$)/, rr = /\/\[[^/]+\](?=\/|$)/;
      "u" > typeof performance && ["mark", "measure", "getEntriesByName"].every((e10) => "function" == typeof performance[e10]);
      class rn extends Error {
      }
      class rs {
        constructor(e10 = []) {
          this.normalizers = e10;
        }
        push(e10) {
          this.normalizers.push(e10);
        }
        normalize(e10) {
          return this.normalizers.reduce((e11, t10) => t10.normalize(e11), e10);
        }
      }
      class ri {
        normalize(e10) {
          return e10.replace(/%5F/g, "_");
        }
      }
      var ra = ((eo = {}).PAGES = "PAGES", eo.PAGES_API = "PAGES_API", eo.APP_PAGE = "APP_PAGE", eo.APP_ROUTE = "APP_ROUTE", eo.IMAGE = "IMAGE", eo);
      let ro = "route-cache", rl = new class extends rs {
        constructor() {
          super([{ normalize: eU }, new ri()]);
        }
        normalize(e10) {
          return super.normalize(e10);
        }
      }();
      function rc(t10, r10) {
        let n10;
        if (!r10) throw new tk("Response cache requires a source route");
        let { sourceRoute: s10 } = r10;
        {
          let { createHash: t11 } = e.r(54799);
          n10 = t11("sha256").update(s10).digest("hex");
        }
        return `/${ro}/${r10.kind}/${n10}/$${(function(t11) {
          let r11 = /^\/index(\/|$)/.test(t11) && !(function(e10, t12 = true) {
            return (void 0 !== e10.split("/").find((e11) => re.find((t13) => e11.startsWith(t13))) && (e10 = (function(e11) {
              let t13, r12, n11;
              for (let s11 of e11.split("/")) if (r12 = re.find((e12) => s11.startsWith(e12))) {
                [t13, n11] = e11.split(r12, 2);
                break;
              }
              if (!t13 || !r12 || !n11) throw Error(`Invalid interception route: ${e11}. Must be in the format /<intercepting route>/(..|...|..)(..)/<intercepted route>`);
              switch (t13 = eU(t13), r12) {
                case "(.)":
                  n11 = "/" === t13 ? `/${n11}` : t13 + "/" + n11;
                  break;
                case "(..)":
                  if ("/" === t13) throw Error(`Invalid interception route: ${e11}. Cannot use (..) marker at the root level, use (.) instead.`);
                  n11 = t13.split("/").slice(0, -1).concat(n11).join("/");
                  break;
                case "(...)":
                  n11 = "/" + n11;
                  break;
                case "(..)(..)":
                  let s11 = t13.split("/");
                  if (s11.length <= 2) throw Error(`Invalid interception route: ${e11}. Cannot use (..)(..) marker at the root level or one level up.`);
                  n11 = s11.slice(0, -2).concat(n11).join("/");
                  break;
                default:
                  throw Error("Invariant: unexpected marker");
              }
              return { interceptingRoute: t13, interceptedRoute: n11 };
            })(e10).interceptedRoute), t12) ? rr.test(e10) : rt.test(e10);
          })(t11) ? `/index${t11}` : "/" === t11 ? "/index" : eD(t11);
          {
            let { posix: t12 } = e.r(14747), n11 = t12.normalize(r11);
            if (n11 !== r11) throw new rn(`Requested and resolved page mismatch: ${r11} ${n11}`);
          }
          return r11;
        })(t10)}`;
      }
      var ru = ((el = {}).APP_PAGE = "APP_PAGE", el.APP_ROUTE = "APP_ROUTE", el.PAGES = "PAGES", el.FETCH = "FETCH", el.REDIRECT = "REDIRECT", el.IMAGE = "IMAGE", el), rh = ((ec = {}).APP_PAGE = "APP_PAGE", ec.APP_ROUTE = "APP_ROUTE", ec.PAGES = "PAGES", ec.FETCH = "FETCH", ec.IMAGE = "IMAGE", ec);
      function rd() {
        let e10, t10, r10 = new Promise((r11, n10) => {
          e10 = r11, t10 = n10;
        });
        return { resolve: e10, reject: t10, promise: r10 };
      }
      class rp {
        constructor(e10, t10, r10) {
          this.prev = null, this.next = null, this.key = e10, this.data = t10, this.size = r10;
        }
      }
      class rf {
        constructor() {
          this.prev = null, this.next = null;
        }
      }
      class rg {
        constructor(e10, t10, r10) {
          this.cache = /* @__PURE__ */ new Map(), this.totalSize = 0, this.maxSize = e10, this.calculateSize = t10, this.onEvict = r10, this.head = new rf(), this.tail = new rf(), this.head.next = this.tail, this.tail.prev = this.head;
        }
        addToHead(e10) {
          e10.prev = this.head, e10.next = this.head.next, this.head.next.prev = e10, this.head.next = e10;
        }
        removeNode(e10) {
          e10.prev.next = e10.next, e10.next.prev = e10.prev;
        }
        moveToHead(e10) {
          this.removeNode(e10), this.addToHead(e10);
        }
        removeTail() {
          let e10 = this.tail.prev;
          return this.removeNode(e10), e10;
        }
        set(e10, t10) {
          let r10 = (null == this.calculateSize ? void 0 : this.calculateSize.call(this, t10, e10)) ?? 1;
          if (r10 <= 0) throw Error(`LRUCache: calculateSize returned ${r10}, but size must be > 0. Items with size 0 would never be evicted, causing unbounded cache growth.`);
          if (r10 > this.maxSize) return console.warn("Single item size exceeds maxSize"), false;
          let n10 = this.cache.get(e10);
          if (n10) n10.data = t10, this.totalSize = this.totalSize - n10.size + r10, n10.size = r10, this.moveToHead(n10);
          else {
            let n11 = new rp(e10, t10, r10);
            this.cache.set(e10, n11), this.addToHead(n11), this.totalSize += r10;
          }
          for (; this.totalSize > this.maxSize && this.cache.size > 0; ) {
            let e11 = this.removeTail();
            this.cache.delete(e11.key), this.totalSize -= e11.size, null == this.onEvict || this.onEvict.call(this, e11.key, e11.data);
          }
          return true;
        }
        has(e10) {
          return this.cache.has(e10);
        }
        get(e10) {
          let t10 = this.cache.get(e10);
          if (t10) return this.moveToHead(t10), t10.data;
        }
        *[Symbol.iterator]() {
          let e10 = this.head.next;
          for (; e10 && e10 !== this.tail; ) {
            let t10 = e10;
            yield [t10.key, t10.data], e10 = e10.next;
          }
        }
        remove(e10) {
          let t10 = this.cache.get(e10);
          t10 && (this.removeNode(t10), this.cache.delete(e10), this.totalSize -= t10.size);
        }
        get size() {
          return this.cache.size;
        }
        get currentSize() {
          return this.totalSize;
        }
      }
      let { env: rm, stdout: ry } = (null == (em = globalThis) ? void 0 : em.process) ?? {}, rb = rm && !rm.NO_COLOR && (rm.FORCE_COLOR || (null == ry ? void 0 : ry.isTTY) && !rm.CI && "dumb" !== rm.TERM);
      (null == ry ? void 0 : ry.isTTY) || rm.NEXT_PRIVATE_PROMPT_OUTPUT;
      let rv = (e10, t10, r10, n10) => {
        let s10 = e10.substring(0, n10) + r10, i10 = e10.substring(n10 + t10.length), a2 = i10.indexOf(t10);
        return ~a2 ? s10 + rv(i10, t10, r10, a2) : s10 + i10;
      }, rw = (e10, t10, r10 = e10) => rb ? (n10) => {
        let s10 = "" + n10, i10 = s10.indexOf(t10, e10.length);
        return ~i10 ? e10 + rv(s10, t10, r10, i10) + t10 : e10 + s10 + t10;
      } : String, r_ = rw("\x1B[1m", "\x1B[22m", "\x1B[22m\x1B[1m");
      rw("\x1B[2m", "\x1B[22m", "\x1B[22m\x1B[2m"), rw("\x1B[3m", "\x1B[23m"), rw("\x1B[4m", "\x1B[24m"), rw("\x1B[7m", "\x1B[27m"), rw("\x1B[8m", "\x1B[28m"), rw("\x1B[9m", "\x1B[29m"), rw("\x1B[30m", "\x1B[39m");
      let rS = rw("\x1B[31m", "\x1B[39m"), rE = rw("\x1B[32m", "\x1B[39m"), rk = rw("\x1B[33m", "\x1B[39m");
      rw("\x1B[34m", "\x1B[39m");
      let rT = rw("\x1B[35m", "\x1B[39m");
      rw("\x1B[38;2;173;127;168m", "\x1B[39m"), rw("\x1B[36m", "\x1B[39m");
      let rR = rw("\x1B[37m", "\x1B[39m");
      rw("\x1B[90m", "\x1B[39m"), rw("\x1B[40m", "\x1B[49m"), rw("\x1B[41m", "\x1B[49m"), rw("\x1B[42m", "\x1B[49m"), rw("\x1B[43m", "\x1B[49m"), rw("\x1B[44m", "\x1B[49m"), rw("\x1B[45m", "\x1B[49m"), rw("\x1B[46m", "\x1B[49m"), rw("\x1B[47m", "\x1B[49m"), rR(r_("\u25CB")), rS(r_("\u2A2F")), rk(r_("\u26A0")), rR(r_(" ")), rE(r_("\u2713")), rT(r_("\xBB")), new rg(1e4, (e10) => e10.length), new rg(1e4, (e10) => e10.length);
      let rP = "ResponseAborted";
      class rx extends Error {
        constructor(...e10) {
          super(...e10), this.name = rP;
        }
      }
      function rA(e10) {
        return (null == e10 ? void 0 : e10.name) === "AbortError" || (null == e10 ? void 0 : e10.name) === rP;
      }
      let rO = "performance" in globalThis && process.env.NEXT_OTEL_PERFORMANCE_PREFIX;
      async function rC(e10, t10, r10, n10) {
        try {
          let s10, { errored: i10, destroyed: a2 } = t10;
          if (i10 || a2) return;
          let o2 = (s10 = new AbortController(), t10.once("close", () => {
            t10.writableFinished || s10.abort(new rx());
          }), s10), l2 = (function(e11, t11, r11) {
            let n11 = false, s11 = rd();
            function i11() {
              s11.resolve();
            }
            e11.on("drain", i11), e11.once("close", () => {
              e11.off("drain", i11), s11.resolve();
            });
            let a3 = rd();
            return e11.once("finish", () => {
              a3.resolve();
            }), new WritableStream({ write: async (t12) => {
              if (!n11) {
                if (n11 = true, rO) {
                  let e12 = null == r11 ? void 0 : r11.snapshot();
                  e12 && performance.measure(`${process.env.NEXT_OTEL_PERFORMANCE_PREFIX}:next-client-component-loading`, { start: e12.clientComponentLoadStart, end: e12.clientComponentLoadStart + e12.clientComponentLoadTimes });
                }
                e11.flushHeaders(), ty().trace(eY.startResponse, { spanName: "start response" }, () => void 0);
              }
              try {
                let r12 = e11.write(t12);
                "flush" in e11 && "function" == typeof e11.flush && e11.flush(), r12 || (await s11.promise, s11 = rd());
              } catch (t13) {
                throw e11.end(), Error("failed to write chunk to response", { cause: t13 });
              }
            }, abort: (t12) => {
              e11.writableFinished || e11.destroy(t12);
            }, close: async () => {
              if (t11 && await t11, !e11.writableFinished) return e11.end(), a3.promise;
            } });
          })(t10, r10, n10);
          await e10.pipeTo(l2, { signal: o2.signal });
        } catch (e11) {
          if (rA(e11)) return;
          throw Error("failed to pipe response", { cause: e11 });
        }
      }
      async function rI(e10, t10, r10, n10) {
        try {
          let { errored: s10, destroyed: i10 } = t10;
          if (s10 || i10) return;
          let a2 = false, o2 = rd(), l2 = false, c2 = () => {
            l2 && !e10.destroyed && (l2 = false, e10.resume());
          };
          t10.on("drain", c2), t10.once("close", () => {
            t10.off("drain", c2), e10.destroy(), o2.resolve();
          }), e10.on("data", (r11) => {
            if (!a2) {
              if (a2 = true, "performance" in globalThis && process.env.NEXT_OTEL_PERFORMANCE_PREFIX) {
                let e11 = null == n10 ? void 0 : n10.snapshot();
                e11 && performance.measure(`${process.env.NEXT_OTEL_PERFORMANCE_PREFIX}:next-client-component-loading`, { start: e11.clientComponentLoadStart, end: e11.clientComponentLoadStart + e11.clientComponentLoadTimes });
              }
              t10.flushHeaders(), ty().trace(eY.startResponse, { spanName: "start response" }, () => void 0);
            }
            let s11 = t10.write(r11);
            "flush" in t10 && "function" == typeof t10.flush && t10.flush(), s11 || (l2 = true, e10.pause());
          }), e10.on("end", async () => {
            r10 && await r10, t10.writableFinished || t10.end(), o2.resolve();
          }), e10.on("error", (e11) => {
            rA(e11) || t10.destroy(e11), o2.resolve();
          }), await o2.promise;
        } catch (e11) {
          if (rA(e11)) return;
          throw Error("failed to pipe response", { cause: e11 });
        }
      }
      function rN(e10) {
        return null !== e10 && "object" == typeof e10 && "function" == typeof e10.pipe && "function" == typeof e10.on && !(e10 instanceof ReadableStream);
      }
      class rj {
        static #e = this.EMPTY = new rj(null, { metadata: {}, contentType: null });
        static fromStatic(e10, t10) {
          return new rj(e10, { metadata: {}, contentType: t10 });
        }
        constructor(e10, { contentType: t10, waitUntil: r10, metadata: n10 }) {
          this.response = e10, this.contentType = t10, this.metadata = n10, this.waitUntil = r10;
        }
        assignMetadata(e10) {
          Object.assign(this.metadata, e10);
        }
        get isNull() {
          return null === this.response;
        }
        get isDynamic() {
          return "string" != typeof this.response;
        }
        toUnchunkedString(e10 = false) {
          if (null === this.response) return "";
          if ("string" != typeof this.response) {
            if (!e10) throw new tk("dynamic responses cannot be unchunked. This is a bug in Next.js");
            return tO(this.readable);
          }
          return this.response;
        }
        get readable() {
          return null === this.response ? new ReadableStream({ start(e10) {
            e10.close();
          } }) : "string" == typeof this.response ? tx(this.response) : Buffer.isBuffer(this.response) ? tA(this.response) : Array.isArray(this.response) ? (function(...e10) {
            if (0 === e10.length) return new ReadableStream({ start(e11) {
              e11.close();
            } });
            if (1 === e10.length) return e10[0];
            let { readable: t10, writable: r10 } = new TransformStream(), n10 = e10[0].pipeTo(r10, { preventClose: true }), s10 = 1;
            for (; s10 < e10.length - 1; s10++) {
              let t11 = e10[s10];
              n10 = n10.then(() => t11.pipeTo(r10, { preventClose: true }));
            }
            let i10 = e10[s10];
            return (n10 = n10.then(() => i10.pipeTo(r10))).catch(tR), t10;
          })(...this.response) : rN(this.response) ? e.r(81111).Readable.toWeb(this.response) : this.response;
        }
        coerce() {
          return null === this.response ? [] : "string" == typeof this.response ? [tx(this.response)] : Array.isArray(this.response) ? this.response : Buffer.isBuffer(this.response) ? [tA(this.response)] : rN(this.response) ? [e.r(81111).Readable.toWeb(this.response)] : [this.response];
        }
        pipeThrough(e10) {
          this.response = this.readable.pipeThrough(e10);
        }
        unshift(e10) {
          this.response = this.coerce(), this.response.unshift(e10);
        }
        push(e10) {
          this.response = this.coerce(), this.response.push(e10);
        }
        async pipeTo(e10) {
          try {
            await this.readable.pipeTo(e10, { preventClose: true }), this.waitUntil && await this.waitUntil, await e10.close();
          } catch (t10) {
            if (rA(t10)) return void await e10.abort(t10);
            throw t10;
          }
        }
        async pipeToNodeResponse(e10) {
          null !== this.response && "string" != typeof this.response && !Buffer.isBuffer(this.response) && !Array.isArray(this.response) && rN(this.response) ? await rI(this.response, e10, this.waitUntil, this.metadata.clientComponentLoadTracker) : await rC(this.readable, e10, this.waitUntil, this.metadata.clientComponentLoadTracker);
        }
      }
      function r$(e10, t10) {
        if (!e10) return t10;
        let r10 = parseInt(e10, 10);
        return Number.isFinite(r10) && r10 > 0 ? r10 : t10;
      }
      r$(process.env.NEXT_PRIVATE_RESPONSE_CACHE_TTL, 1e4), r$(process.env.NEXT_PRIVATE_RESPONSE_CACHE_MAX_SIZE, 150);
      var rL = e.i(35367);
      class rD {
        constructor(e10) {
          this.fs = e10, this.tasks = [];
        }
        findOrCreateTask(e10) {
          for (let t11 of this.tasks) if (t11[0] === e10) return t11;
          let t10 = this.fs.mkdir(e10);
          t10.catch(() => {
          });
          let r10 = [e10, t10, []];
          return this.tasks.push(r10), r10;
        }
        append(e10, t10) {
          let r10 = this.findOrCreateTask(rL.default.dirname(e10)), n10 = r10[1].then(() => this.fs.writeFile(e10, t10));
          n10.catch(() => {
          }), r10[2].push(n10);
        }
        wait() {
          return Promise.all(this.tasks.flatMap((e10) => e10[2]));
        }
      }
      var rU = e.i(96476);
      class rM {
        static #e = this.debug = !!process.env.NEXT_PRIVATE_DEBUG_CACHE;
        static #t = this.seedReads = /* @__PURE__ */ new Map();
        constructor(e10) {
          this.fs = e10.fs, this.flushToDisk = e10.flushToDisk, this.serverDistDir = e10.serverDistDir, this.revalidatedTags = e10.revalidatedTags, e10.maxMemoryCacheSize ? rM.memoryCache ? rM.debug && console.log("FileSystemCache: memory store already initialized") : (rM.debug && console.log("FileSystemCache: using memory store for fetch cache"), rM.memoryCache = (0, rU.getMemoryCache)(e10.maxMemoryCacheSize)) : rM.debug && console.log("FileSystemCache: not using memory store for fetch cache");
        }
        resetRequestCache() {
        }
        getSeedReadState(e10) {
          return rM.seedReads.get(`${this.serverDistDir}:${e10}`);
        }
        beginSeedRead(e10) {
          let t10 = `${this.serverDistDir}:${e10}`, r10 = rM.seedReads.get(t10);
          return r10 || (r10 = { readers: 0, version: 0 }, rM.seedReads.set(t10, r10)), r10.readers++, { stateKey: t10, state: r10, version: r10.version };
        }
        finishSeedRead(e10, t10) {
          t10.readers--, 0 !== t10.readers || t10.promotion || rM.seedReads.delete(e10);
        }
        async revalidateTag(e10, t10) {
          if (e10 = "string" == typeof e10 ? [e10] : e10, rM.debug && console.log("FileSystemCache: revalidateTag", e10, t10), 0 === e10.length) return;
          let r10 = Date.now();
          for (let n10 of e10) {
            let e11 = tT.tagsManifest.get(n10) || {};
            if (t10) {
              let s10 = { ...e11 };
              s10.stale = r10, void 0 !== t10.expire && (s10.expired = r10 + 1e3 * t10.expire), tT.tagsManifest.set(n10, s10);
            } else tT.tagsManifest.set(n10, { ...e11, expired: r10 });
          }
        }
        async get(...e10) {
          var t10, r10, n10, s10, i10, a2, o2, l2, c2, u2, h2, d2, p2, f2;
          let g2, [S2, E2] = e10, { kind: k2 } = E2, T2 = S2, R2 = null == (t10 = rM.memoryCache) ? void 0 : t10.get(S2), P2 = null == (r10 = this.getSeedReadState(S2)) ? void 0 : r10.promotion;
          !R2 && P2 && (await P2, R2 = null == (o2 = rM.memoryCache) ? void 0 : o2.get(S2)), rM.debug && (k2 === rh.FETCH ? console.log("FileSystemCache: get", S2, E2.tags, k2, !!R2) : console.log("FileSystemCache: get", S2, k2, !!R2));
          let x2 = k2 === rh.PAGES || k2 === rh.APP_PAGE || k2 === rh.APP_ROUTE;
          if (!R2 && x2 && S2.startsWith(`/${ro}/`) && 1) {
            let e11 = this.getFilePath(k2 === rh.APP_ROUTE ? `${S2}.body` : `${S2}.html`, k2);
            if (!this.fs.existsSync(e11)) {
              let e12 = S2.indexOf("/$/");
              if (-1 !== e12) {
                let t11 = S2.slice(e12 + 2), r11 = this.getFilePath(`${t11}${w}`, k2);
                try {
                  let e13 = JSON.parse(this.fs.readFileSync(r11, "utf8")), n11 = S2.indexOf("/$/"), s11 = e13.routeCache ? rc("/", e13.routeCache.owner) : void 0;
                  (null == (l2 = e13.routeCache) ? void 0 : l2.key) === S2 && (e13.routeCache.isFallback === !!E2.isFallback || k2 === rh.APP_PAGE && E2.isRoutePPREnabled && null != e13.postponed) && (null == s11 ? void 0 : s11.slice(0, s11.indexOf("/$/"))) === S2.slice(0, n11) && (T2 = t11, g2 = this.beginSeedRead(S2));
                } catch {
                }
              }
            }
          }
          if (!R2) try {
            if (k2 === rh.APP_ROUTE) {
              let e11 = this.getFilePath(`${T2}.body`, rh.APP_ROUTE), t11 = await this.fs.readFile(e11), { mtime: r11 } = await this.fs.stat(e11), n11 = JSON.parse(await this.fs.readFile(e11.replace(/\.body$/, w), "utf8"));
              R2 = { lastModified: n11.routeCacheLastModified ?? r11.getTime(), value: { kind: ru.APP_ROUTE, body: t11, headers: n11.headers, status: n11.status }, cacheControl: n11.cacheControl };
            } else {
              let e11 = this.getFilePath(k2 === rh.FETCH ? T2 : `${T2}.html`, k2), t11 = await this.fs.readFile(e11, "utf8"), { mtime: r11 } = await this.fs.stat(e11);
              if (k2 === rh.FETCH) {
                let { tags: e12, fetchIdx: n11, fetchUrl: s11 } = E2;
                if (!this.flushToDisk) return null;
                let i11 = r11.getTime(), a3 = JSON.parse(t11);
                if (R2 = { lastModified: i11, value: a3 }, (null == (c2 = R2.value) ? void 0 : c2.kind) === ru.FETCH) {
                  let t12 = null == (u2 = R2.value) ? void 0 : u2.tags;
                  (null == e12 ? void 0 : e12.every((e13) => null == t12 ? void 0 : t12.includes(e13))) || (rM.debug && console.log("FileSystemCache: tags vs storedTags mismatch", e12, t12), await this.set(S2, R2.value, { fetchCache: true, tags: e12, fetchIdx: n11, fetchUrl: s11 }));
                }
              } else if (k2 === rh.APP_PAGE) {
                let n11, s11, i11 = JSON.parse(await this.fs.readFile(e11.replace(/\.html$/, w), "utf8"));
                if (null == i11 ? void 0 : i11.segmentPaths) {
                  let e12 = /* @__PURE__ */ new Map();
                  n11 = e12;
                  let t12 = T2 + m;
                  await Promise.all(i11.segmentPaths.map(async (r12) => {
                    let n12 = this.getFilePath(t12 + r12 + y, rh.APP_PAGE);
                    try {
                      e12.set(r12, await this.fs.readFile(n12));
                    } catch {
                    }
                  }));
                }
                E2.isFallback || E2.isRoutePPREnabled && (null == i11 ? void 0 : i11.postponed) != null || (s11 = await this.fs.readFile(this.getFilePath(`${T2}${b}`, rh.APP_PAGE))), R2 = { lastModified: i11.routeCacheLastModified ?? r11.getTime(), value: { kind: ru.APP_PAGE, html: t11, rscData: s11, postponed: null == i11 ? void 0 : i11.postponed, headers: null == i11 ? void 0 : i11.headers, status: null == i11 ? void 0 : i11.status, segmentData: n11 }, cacheControl: null == i11 ? void 0 : i11.cacheControl };
              } else if (k2 === rh.PAGES) {
                let n11 = JSON.parse(await this.fs.readFile(e11.replace(/\.html$/, w), "utf8")), s11 = {};
                E2.isFallback || (s11 = JSON.parse(await this.fs.readFile(this.getFilePath(`${T2}${v}`, rh.PAGES), "utf8"))), R2 = { lastModified: n11.routeCacheLastModified ?? r11.getTime(), value: { kind: ru.PAGES, html: t11, pageData: s11, headers: null == n11 ? void 0 : n11.headers, status: null == n11 ? void 0 : n11.status } };
              } else throw Error(`Invariant: Unexpected route kind ${k2} in file system cache.`);
            }
            R2 && !g2 && (null == (h2 = rM.memoryCache) || h2.set(S2, R2));
          } catch {
            return g2 && this.finishSeedRead(g2.stateKey, g2.state), null;
          }
          if ((null == R2 || null == (n10 = R2.value) ? void 0 : n10.kind) === ru.APP_PAGE || (null == R2 || null == (s10 = R2.value) ? void 0 : s10.kind) === ru.APP_ROUTE || (null == R2 || null == (i10 = R2.value) ? void 0 : i10.kind) === ru.PAGES) {
            let e11 = null == (d2 = R2.value.headers) ? void 0 : d2[_];
            if ("string" == typeof e11) {
              let t11 = e11.split(",");
              if (t11.length > 0 && (0, tT.areTagsExpired)(t11, R2.lastModified)) return rM.debug && console.log("FileSystemCache: expired tags", t11), g2 && this.finishSeedRead(g2.stateKey, g2.state), null;
            }
          } else if ((null == R2 || null == (a2 = R2.value) ? void 0 : a2.kind) === ru.FETCH) {
            let e11 = E2.kind === rh.FETCH ? [...E2.tags || [], ...E2.softTags || []] : [];
            if (e11.some((e12) => this.revalidatedTags.includes(e12))) return rM.debug && console.log("FileSystemCache: was revalidated", e11), null;
            if ((0, tT.areTagsExpired)(e11, R2.lastModified)) return rM.debug && console.log("FileSystemCache: expired tags", e11), null;
          }
          if (g2 && R2) {
            let { stateKey: e11, state: t11, version: r11 } = g2;
            try {
              t11.version === r11 && (await this.promoteSeed(S2, T2, R2, E2, e11, t11, r11), t11.version !== r11 || (null == (p2 = rM.memoryCache) ? void 0 : p2.get(S2)) || null == (f2 = rM.memoryCache) || f2.set(S2, R2));
            } finally {
              this.finishSeedRead(e11, t11);
            }
          }
          return R2 ?? null;
        }
        async promoteSeed(e10, t10, r10, n10, s10, i10, a2) {
          let o2 = this.fs.writeFileAtomic;
          if (!this.flushToDisk || !o2 || !r10.value) return;
          if (i10.promotion) return void await i10.promotion;
          let l2 = (async () => {
            let s11 = r10.value;
            if (!s11 || i10.version !== a2 || s11.kind !== ru.PAGES && s11.kind !== ru.APP_PAGE && s11.kind !== ru.APP_ROUTE) return;
            let l3 = n10.kind, c2 = this.getFilePath(s11.kind === ru.APP_ROUTE ? `${e10}.body` : `${e10}.html`, l3);
            if (this.fs.existsSync(c2)) return;
            let u2 = this.getFilePath(s11.kind === ru.APP_ROUTE ? `${t10}.body` : `${t10}.html`, l3), h2 = u2.replace(s11.kind === ru.APP_ROUTE ? /\.body$/ : /\.html$/, w), d2 = JSON.parse(await this.fs.readFile(h2, "utf8"));
            d2.routeCacheLastModified = r10.lastModified;
            let p2 = [];
            s11.kind !== ru.PAGES || n10.isFallback ? s11.kind === ru.APP_PAGE && (n10.isFallback || n10.isRoutePPREnabled && null != d2.postponed || p2.push({ path: this.getFilePath(`${e10}${b}`, l3), data: await this.fs.readFile(this.getFilePath(`${t10}${b}`, l3)) }), p2.push(...await Promise.all((d2.segmentPaths ?? []).map(async (r11) => ({ path: this.getFilePath(e10 + m + r11 + y, l3), data: await this.fs.readFile(this.getFilePath(t10 + m + r11 + y, l3)) }))))) : p2.push({ path: this.getFilePath(`${e10}${v}`, l3), data: await this.fs.readFile(this.getFilePath(`${t10}${v}`, l3)) });
            let f2 = new rD(this.fs);
            for (let e11 of p2) f2.append(e11.path, e11.data);
            if (await f2.wait(), i10.version !== a2) return;
            let g2 = c2.replace(s11.kind === ru.APP_ROUTE ? /\.body$/ : /\.html$/, w);
            await this.fs.mkdir(rL.default.dirname(g2)), await this.fs.writeFile(g2, JSON.stringify(d2)), i10.version !== a2 || this.fs.existsSync(c2) || await o2.call(this.fs, c2, await this.fs.readFile(u2));
          })();
          i10.promotion = l2.catch((e11) => {
            rM.debug && console.log("FileSystemCache: failed to promote build seed", e11);
          });
          try {
            await i10.promotion;
          } finally {
            i10.promotion && (i10.promotion = void 0), 0 === i10.readers && rM.seedReads.delete(s10);
          }
        }
        async set(e10, t10, r10) {
          var n10;
          let s10 = r10.fetchCache ? void 0 : r10.cacheControl, i10 = this.getSeedReadState(e10);
          if (i10 && i10.version++, null == (n10 = rM.memoryCache) || n10.set(e10, { value: t10, lastModified: Date.now(), cacheControl: s10 }), rM.debug && console.log("FileSystemCache: set", e10), !this.flushToDisk || !t10) return;
          await (null == i10 ? void 0 : i10.promotion);
          let a2 = new rD(this.fs);
          if (t10.kind === ru.APP_ROUTE) {
            let r11 = this.getFilePath(`${e10}.body`, rh.APP_ROUTE);
            a2.append(r11, t10.body);
            let n11 = { headers: t10.headers, status: t10.status, postponed: void 0, segmentPaths: void 0, prefetchHints: void 0, cacheControl: s10 };
            a2.append(r11.replace(/\.body$/, w), JSON.stringify(n11, null, 2));
          } else if (t10.kind === ru.PAGES || t10.kind === ru.APP_PAGE) {
            let n11 = t10.kind === ru.APP_PAGE, i11 = this.getFilePath(`${e10}.html`, n11 ? rh.APP_PAGE : rh.PAGES);
            if (a2.append(i11, t10.html), r10.fetchCache || r10.isFallback || r10.isRoutePPREnabled || a2.append(this.getFilePath(`${e10}${n11 ? b : v}`, n11 ? rh.APP_PAGE : rh.PAGES), n11 ? t10.rscData : JSON.stringify(t10.pageData)), (null == t10 ? void 0 : t10.kind) === ru.APP_PAGE) {
              let e11;
              if (t10.segmentData) {
                e11 = [];
                let r12 = i11.replace(/\.html$/, m);
                for (let [n12, s11] of t10.segmentData) {
                  e11.push(n12);
                  let t11 = r12 + n12 + y;
                  a2.append(t11, s11);
                }
              }
              let r11 = { headers: t10.headers, status: t10.status, postponed: t10.postponed, segmentPaths: e11, prefetchHints: void 0, cacheControl: s10 };
              a2.append(i11.replace(/\.html$/, w), JSON.stringify(r11));
            } else {
              let e11 = { headers: t10.headers, status: t10.status, postponed: void 0, segmentPaths: void 0, prefetchHints: void 0 };
              a2.append(i11.replace(/\.html$/, w), JSON.stringify(e11));
            }
          } else if (t10.kind === ru.FETCH) {
            let n11 = this.getFilePath(e10, rh.FETCH);
            a2.append(n11, JSON.stringify({ ...t10, tags: r10.fetchCache ? r10.tags : [] }));
          }
          await a2.wait();
        }
        getFilePath(e10, t10) {
          let r10;
          switch (t10) {
            case rh.FETCH:
              r10 = rL.default.join(this.serverDistDir, "..", "cache", "fetch-cache");
              break;
            case rh.PAGES:
              r10 = rL.default.join(this.serverDistDir, "pages");
              break;
            case rh.IMAGE:
            case rh.APP_PAGE:
            case rh.APP_ROUTE:
              r10 = rL.default.join(this.serverDistDir, "app");
              break;
            default:
              throw Error(`Unexpected file path kind: ${t10}`);
          }
          (t10 === rh.PAGES || t10 === rh.APP_PAGE || t10 === rh.APP_ROUTE) && e10.startsWith(`/${ro}/`) && (r10 = rL.default.join(this.serverDistDir, "."));
          let n10 = rL.default.join(r10, e10);
          if (!(n10.startsWith(r10 + rL.default.sep) || n10 === r10)) throw Error(`Invalid file path: ${n10}`);
          return n10;
        }
      }
      var rq = e.i(55292);
      function rB(e10) {
        let t10 = "buffer" in e10 ? new Uint8Array(e10.buffer, e10.byteOffset, e10.byteLength) : new Uint8Array(e10), r10 = "";
        for (let e11 of t10) r10 += e11.toString(16).padStart(2, "0");
        return r10;
      }
      async function rF(t10) {
        return e.r(54799).createHash("sha256").update(t10).digest("hex");
      }
      e.i(8225);
      class rH {
        static #e = this.debug = !!process.env.NEXT_PRIVATE_DEBUG_CACHE;
        constructor({ fs: e10, dev: t10, flushToDisk: r10, minimalMode: n10, serverDistDir: s10, requestHeaders: i10, maxMemoryCacheSize: a2, previewProps: o2, prerenderManifest: l2, fetchCacheKeyPrefix: c2, CurCacheHandler: u2, allowedRevalidateHeaderKeys: h2, locales: d2 }) {
          var p2;
          this.locks = /* @__PURE__ */ new Map(), this.hasCustomCacheHandler = !!u2;
          let g2 = /* @__PURE__ */ Symbol.for("@next/cache-handlers"), m2 = globalThis;
          if (u2) rH.debug && console.log("IncrementalCache: using custom cache handler", u2.name);
          else {
            let t11 = m2[g2];
            (null == t11 ? void 0 : t11.FetchCache) ? (u2 = t11.FetchCache, rH.debug && console.log("IncrementalCache: using global FetchCache cache handler")) : e10 && s10 && (rH.debug && console.log("IncrementalCache: using filesystem cache handler"), u2 = rM);
          }
          process.env.__NEXT_TEST_MAX_ISR_CACHE && (a2 = parseInt(process.env.__NEXT_TEST_MAX_ISR_CACHE, 10)), this.dev = t10, this.disableForTestmode = "true" === process.env.NEXT_PRIVATE_TEST_PROXY, this.minimalMode = n10, this.requestHeaders = i10, this.allowedRevalidateHeaderKeys = h2, this.previewProps = o2, this.prerenderManifest = l2, this.locales = d2, this.cacheControls = new rq.SharedCacheControls(this.prerenderManifest, d2), this.fetchCacheKeyPrefix = c2;
          let y2 = [];
          i10[f] === this.previewProps.previewModeId && (this.isOnDemandRevalidate = true), n10 && (y2 = this.revalidatedTags = (p2 = this.previewProps.previewModeId, "string" == typeof i10[S] && i10["x-next-revalidate-tag-token"] === p2 ? i10[S].split(",") : [])), u2 && (this.cacheHandler = new u2({ dev: t10, fs: e10, flushToDisk: r10, serverDistDir: s10, revalidatedTags: y2, maxMemoryCacheSize: a2, _requestHeaders: i10, fetchCacheKeyPrefix: c2 }));
        }
        calculateRevalidate(e10, t10, r10, n10) {
          if (r10) return Math.floor(performance.timeOrigin + performance.now() - 1e3);
          let s10 = e10 ? e10.revalidate : !n10 && 1;
          return "number" == typeof s10 ? 1e3 * s10 + t10 : s10;
        }
        resetRequestCache() {
          var e10, t10;
          null == (t10 = this.cacheHandler) || null == (e10 = t10.resetRequestCache) || e10.call(t10);
        }
        async lock(e10) {
          for (; ; ) {
            let t11 = this.locks.get(e10);
            if (rH.debug && console.log("IncrementalCache: lock get", e10, !!t11), !t11) break;
            await t11;
          }
          let { resolve: t10, promise: r10 } = rd();
          return rH.debug && console.log("IncrementalCache: successfully locked", e10), this.locks.set(e10, r10), () => {
            t10(), this.locks.delete(e10);
          };
        }
        async revalidateTag(e10, t10) {
          var r10;
          return null == (r10 = this.cacheHandler) ? void 0 : r10.revalidateTag(e10, t10);
        }
        async generateSimpleCacheKey(e10) {
          return rF(JSON.stringify(["v4", this.fetchCacheKeyPrefix || "", e10]));
        }
        async generateCacheKey(e10, t10 = {}) {
          let r10 = [], n10 = new TextEncoder(), s10 = null, i10 = t10.body;
          if (i10) if ("object" == typeof i10 && "byteLength" in i10) r10.push(`bytes:${rB(i10)}`), t10._ogBody = i10;
          else if ("function" == typeof i10.getReader) {
            let e11 = [];
            try {
              await i10.pipeTo(new WritableStream({ write(t11) {
                e11.push("string" == typeof t11 ? n10.encode(t11) : t11);
              } }));
              let s11 = e11.reduce((e12, t11) => e12 + t11.length, 0), a3 = new Uint8Array(s11), o2 = 0;
              for (let t11 of e11) a3.set(t11, o2), o2 += t11.length;
              r10.push(`bytes:${rB(a3)}`), t10._ogBody = a3;
            } catch (e12) {
              console.error("Problem reading body", e12);
            }
          } else if ("function" == typeof i10.keys) for (let [e11, n11] of (s10 = "[object FormData]" === String(i10) ? "multipart/form-data; boundary=" : "application/x-www-form-urlencoded;charset=UTF-8", t10._ogBody = i10, i10.entries())) r10.push(`key:${e11}`), "string" == typeof n11 ? r10.push(`str:${n11}`) : r10.push("file", n11.name, n11.type, `bytes:${rB(await n11.arrayBuffer())}`);
          else if ("function" == typeof i10.arrayBuffer) {
            let e11 = await i10.arrayBuffer();
            r10.push("blob", i10.type, `bytes:${rB(e11)}`), t10._ogBody = new Blob([e11], { type: i10.type }), s10 = i10.type;
          } else if ("string" == typeof i10) r10.push(`str:${i10}`), t10._ogBody = i10, s10 = "text/plain;charset=UTF-8";
          else throw Error(`Unsupported body type: ${typeof i10}`);
          let a2 = "function" == typeof (t10.headers || {}).keys ? Object.fromEntries(t10.headers) : Object.assign({}, t10.headers);
          return "traceparent" in a2 && delete a2.traceparent, "tracestate" in a2 && delete a2.tracestate, rF(JSON.stringify(["v4", this.fetchCacheKeyPrefix || "", e10, t10.method, s10, a2, t10.mode, t10.redirect, t10.credentials, t10.referrer, t10.referrerPolicy, t10.integrity, t10.cache, r10]));
        }
        async get(e10, t10) {
          var r10, n10, s10, i10, a2, o2, l2;
          let c2, u2;
          if (t10.kind === rh.IMAGE) throw new tk("Images must use the image optimizer cache");
          if (t10.kind === rh.FETCH) {
            let r11 = tS.workUnitAsyncStorage.getStore(), n11 = r11 ? (0, tS.getResumeDataCache)(r11) : null;
            if (n11) {
              let r12 = n11.fetch.get(e10);
              if ((null == r12 ? void 0 : r12.kind) === ru.FETCH) {
                let n12 = eB.workAsyncStorage.getStore();
                if (![...t10.tags || [], ...t10.softTags || []].some((e11) => {
                  var t11, r13;
                  return (null == (t11 = this.revalidatedTags) ? void 0 : t11.includes(e11)) || (null == n12 || null == (r13 = n12.pendingRevalidatedTags) ? void 0 : r13.some((t12) => t12.tag === e11));
                })) return rH.debug && console.log("IncrementalCache: rdc:hit", e10), { isStale: false, value: r12 };
                rH.debug && console.log("IncrementalCache: rdc:revalidated-tag", e10);
              } else rH.debug && console.log("IncrementalCache: rdc:miss", e10);
            } else rH.debug && console.log("IncrementalCache: rdc:no-resume-data");
          }
          if (this.disableForTestmode || this.dev && (t10.kind !== rh.FETCH || "no-cache" === this.requestHeaders["cache-control"])) return null;
          let h2 = e10, d2 = t10;
          if (t10.kind !== rh.FETCH) {
            let { route: r11, ...n11 } = t10;
            h2 = rc(e10, r11), d2 = n11;
          }
          let p2 = await (null == (r10 = this.cacheHandler) ? void 0 : r10.get(h2, d2));
          if (t10.kind === rh.FETCH) {
            if (!p2) return null;
            if ((null == (s10 = p2.value) ? void 0 : s10.kind) !== ru.FETCH) throw new tk(`Expected cached value for cache key ${JSON.stringify(e10)} to be a "FETCH" kind, got ${JSON.stringify(null == (i10 = p2.value) ? void 0 : i10.kind)} instead.`);
            let r11 = eB.workAsyncStorage.getStore(), n11 = [...t10.tags || [], ...t10.softTags || []];
            if (n11.some((e11) => {
              var t11, n12;
              return (null == (t11 = this.revalidatedTags) ? void 0 : t11.includes(e11)) || (null == r11 || null == (n12 = r11.pendingRevalidatedTags) ? void 0 : n12.some((t12) => t12.tag === e11));
            })) return rH.debug && console.log("IncrementalCache: expired tag", e10), null;
            let a3 = tS.workUnitAsyncStorage.getStore();
            if (a3) {
              let t11 = (0, tS.getResumeDataCache)(a3);
              (null == t11 ? void 0 : t11.mutable) && (rH.debug && console.log("IncrementalCache: rdc:set", e10), t11.fetch.set(e10, p2.value));
            }
            let o3 = t10.revalidate || p2.value.revalidate, l3 = (performance.timeOrigin + performance.now() - (p2.lastModified || 0)) / 1e3 > o3, c3 = p2.value.data;
            return (0, tT.areTagsExpired)(n11, p2.lastModified) ? null : ((0, tT.areTagsStale)(n11, p2.lastModified) && (l3 = true), { isStale: l3, value: { kind: ru.FETCH, data: c3, revalidate: o3 } });
          }
          if ((null == p2 || null == (n10 = p2.value) ? void 0 : n10.kind) === ru.FETCH) throw new tk(`Expected cached value for cache key ${JSON.stringify(e10)} not to be a ${JSON.stringify(t10.kind)} kind, got "FETCH" instead.`);
          let f2 = null, { isFallback: g2 } = t10, m2 = this.cacheControls.get(e10, t10.route);
          if ((null == p2 ? void 0 : p2.cacheControl) && (m2 = p2.cacheControl, this.cacheControls.set(h2, m2)), (null == p2 ? void 0 : p2.lastModified) === -1) c2 = -1, u2 = -31536e6;
          else {
            let e11 = performance.timeOrigin + performance.now(), r11 = (null == p2 ? void 0 : p2.lastModified) || e11;
            u2 = this.calculateRevalidate(m2, r11, this.dev ?? false, t10.isFallback);
            let n11 = "number" == typeof (null == m2 ? void 0 : m2.expire) ? 1e3 * m2.expire + r11 : void 0;
            if (void 0 !== n11 && n11 < e11) c2 = -1;
            else if (void 0 === (c2 = false !== u2 && u2 < e11 || void 0) && ((null == p2 || null == (a2 = p2.value) ? void 0 : a2.kind) === ru.APP_PAGE || (null == p2 || null == (o2 = p2.value) ? void 0 : o2.kind) === ru.APP_ROUTE)) {
              let e12 = null == (l2 = p2.value.headers) ? void 0 : l2[_];
              if ("string" == typeof e12) {
                let t11 = e12.split(",");
                t11.length > 0 && ((0, tT.areTagsExpired)(t11, r11) ? c2 = -1 : (0, tT.areTagsStale)(t11, r11) && (c2 = true));
              }
            }
          }
          return p2 && (f2 = { isStale: c2, cacheControl: m2, revalidateAfter: u2, value: p2.value, isFallback: g2 }), !p2 && this.prerenderManifest.notFoundRoutes.includes(e10) && (function(e11, t11, r11, n11) {
            if (!r11) return false;
            let s11 = null === r11.dataRoute ? ra.APP_ROUTE : r11.dataRoute.endsWith(".json") ? ra.PAGES : r11.dataRoute.endsWith(".rsc") ? ra.APP_PAGE : void 0;
            return s11 === t11.kind && (("srcRoute" in r11 ? r11.srcRoute : r11.fallbackSourceRoute) ?? (s11 === ra.PAGES ? M(e11, n11).pathname : e11)) === (s11 === ra.PAGES ? t11.sourceRoute : rl.normalize(t11.sourceRoute));
          })(e10, t10.route, this.prerenderManifest.routes[e10], this.locales) && (f2 = { isStale: c2, value: null, cacheControl: m2, revalidateAfter: u2, isFallback: g2 }, this.set(e10, f2.value, { ...t10, cacheControl: m2 })), f2;
        }
        async set(e10, t10, r10) {
          if ("kind" in r10 && r10.kind === rh.IMAGE) throw new tk("Images must use the image optimizer cache");
          if ((null == t10 ? void 0 : t10.kind) === ru.FETCH) {
            let r11 = tS.workUnitAsyncStorage.getStore(), n11 = r11 ? (0, tS.getResumeDataCache)(r11) : null;
            (null == n11 ? void 0 : n11.mutable) && (rH.debug && console.log("IncrementalCache: rdc:set", e10), n11.fetch.set(e10, t10));
          }
          if (this.disableForTestmode || this.dev && !r10.fetchCache) return;
          let n10 = e10, s10 = r10;
          if (!r10.fetchCache) {
            let { route: t11, ...i11 } = r10;
            if (!t11) throw new tk("Response cache requires a source route");
            n10 = rc(e10, t11), s10 = i11;
          }
          let i10 = JSON.stringify(t10).length;
          if (r10.fetchCache && i10 > 2097152 && !this.hasCustomCacheHandler && !r10.isImplicitBuildTimeCache) {
            let t11 = `Failed to set Next.js data cache for ${r10.fetchUrl || e10}, items over 2MB can not be cached (${i10} bytes)`;
            if (this.dev) throw Error(t11);
            console.warn(t11);
            return;
          }
          try {
            var a2;
            !r10.fetchCache && r10.cacheControl && this.cacheControls.set(n10, r10.cacheControl), await (null == (a2 = this.cacheHandler) ? void 0 : a2.set(n10, t10, s10));
          } catch (t11) {
            console.warn("Failed to update prerender cache for", e10, t11);
          }
        }
      }
      let rG = /* @__PURE__ */ Symbol.for("@supabase/supabase-js.traceContextExtractor");
      class rW extends Error {
        constructor(e10, t10 = "FunctionsError", r10) {
          super(e10), this.name = t10, this.context = r10;
        }
        toJSON() {
          return { name: this.name, message: this.message, context: this.context };
        }
      }
      class rV extends rW {
        constructor(e10) {
          super("Failed to send a request to the Edge Function", "FunctionsFetchError", e10);
        }
      }
      class rz extends rW {
        constructor(e10) {
          super("Relay Error invoking the Edge Function", "FunctionsRelayError", e10);
        }
      }
      class rK extends rW {
        constructor(e10) {
          super("Edge Function returned a non-2xx status code", "FunctionsHttpError", e10);
        }
      }
      (eu = ey || (ey = {})).Any = "any", eu.ApNortheast1 = "ap-northeast-1", eu.ApNortheast2 = "ap-northeast-2", eu.ApSouth1 = "ap-south-1", eu.ApSoutheast1 = "ap-southeast-1", eu.ApSoutheast2 = "ap-southeast-2", eu.CaCentral1 = "ca-central-1", eu.EuCentral1 = "eu-central-1", eu.EuWest1 = "eu-west-1", eu.EuWest2 = "eu-west-2", eu.EuWest3 = "eu-west-3", eu.SaEast1 = "sa-east-1", eu.UsEast1 = "us-east-1", eu.UsWest1 = "us-west-1", eu.UsWest2 = "us-west-2";
      "function" == typeof SuppressedError && SuppressedError;
      class rJ {
        constructor(e10, { headers: t10 = {}, customFetch: r10, region: n10 = ey.Any } = {}) {
          this.url = e10, this.headers = t10, this.region = n10, this.fetch = r10 ? (...e11) => r10(...e11) : (...e11) => fetch(...e11);
        }
        setAuth(e10) {
          this.headers.Authorization = `Bearer ${e10}`;
        }
        invoke(e10) {
          var t10, r10, n10, s10;
          return t10 = this, r10 = arguments, n10 = void 0, s10 = function* (e11, t11 = {}) {
            var r11, n11;
            let s11, i10, a2;
            try {
              let n12, { headers: o2, method: l2, body: c2, signal: u2, timeout: h2 } = t11, d2 = {}, { region: p2 } = t11;
              p2 || (p2 = this.region);
              let f2 = new URL(`${this.url}/${e11}`);
              p2 && "any" !== p2 && (d2["x-region"] = p2, f2.searchParams.set("forceFunctionRegion", p2));
              let g2 = !!o2 && Object.keys(o2).some((e12) => "content-type" === e12.toLowerCase());
              c2 && !g2 ? "u" > typeof Blob && c2 instanceof Blob || c2 instanceof ArrayBuffer ? (d2["Content-Type"] = c2.type || "application/octet-stream", n12 = c2) : "string" == typeof c2 ? (d2["Content-Type"] = "text/plain", n12 = c2) : "u" > typeof FormData && c2 instanceof FormData ? n12 = c2 : (d2["Content-Type"] = "application/json", n12 = JSON.stringify(c2)) : n12 = !c2 || "string" == typeof c2 || "u" > typeof Blob && c2 instanceof Blob || c2 instanceof ArrayBuffer || "u" > typeof FormData && c2 instanceof FormData ? c2 : JSON.stringify(c2);
              let m2 = u2;
              h2 && (i10 = new AbortController(), s11 = setTimeout(() => i10.abort(), h2), u2 ? (m2 = i10.signal, a2 = () => i10.abort(), u2.addEventListener("abort", a2)) : m2 = i10.signal);
              let y2 = yield this.fetch(f2.toString(), { method: l2 || "POST", headers: Object.assign(Object.assign(Object.assign({}, d2), this.headers), o2), body: n12, signal: m2 }).catch((e12) => {
                throw new rV(e12);
              }), b2 = y2.headers.get("x-relay-error");
              if (b2 && "true" === b2) throw new rz(y2);
              if (!y2.ok) throw new rK(y2);
              let v2 = (null != (r11 = y2.headers.get("Content-Type")) ? r11 : "text/plain").split(";")[0].trim().toLowerCase();
              return { data: "application/json" === v2 ? yield y2.json() : "application/octet-stream" === v2 || "application/pdf" === v2 ? yield y2.blob() : "text/event-stream" === v2 ? y2 : "multipart/form-data" === v2 ? yield y2.formData() : yield y2.text(), error: null, response: y2 };
            } catch (e12) {
              return { data: null, error: e12, response: e12 instanceof rK || e12 instanceof rz ? e12.context : void 0 };
            } finally {
              s11 && clearTimeout(s11), a2 && (null == (n11 = t11.signal) || n11.removeEventListener("abort", a2));
            }
          }, new (n10 || (n10 = Promise))(function(e11, i10) {
            function a2(e12) {
              try {
                l2(s10.next(e12));
              } catch (e13) {
                i10(e13);
              }
            }
            function o2(e12) {
              try {
                l2(s10.throw(e12));
              } catch (e13) {
                i10(e13);
              }
            }
            function l2(t11) {
              var r11;
              t11.done ? e11(t11.value) : ((r11 = t11.value) instanceof n10 ? r11 : new n10(function(e12) {
                e12(r11);
              })).then(a2, o2);
            }
            l2((s10 = s10.apply(t10, r10 || [])).next());
          });
        }
      }
      var rX = class extends Error {
        constructor(e10) {
          super(e10.message), this.name = "PostgrestError", this.details = e10.details, this.hint = e10.hint, this.code = e10.code;
        }
        toJSON() {
          return { name: this.name, message: this.message, details: this.details, hint: this.hint, code: this.code };
        }
      };
      let rY = (e10) => Math.min(1e3 * 2 ** e10, 3e4), rQ = [520, 503], rZ = ["GET", "HEAD", "OPTIONS"];
      function r0(e10) {
        return (r0 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(e11) {
          return typeof e11;
        } : function(e11) {
          return e11 && "function" == typeof Symbol && e11.constructor === Symbol && e11 !== Symbol.prototype ? "symbol" : typeof e11;
        })(e10);
      }
      function r1(e10, t10) {
        var r10 = Object.keys(e10);
        if (Object.getOwnPropertySymbols) {
          var n10 = Object.getOwnPropertySymbols(e10);
          t10 && (n10 = n10.filter(function(t11) {
            return Object.getOwnPropertyDescriptor(e10, t11).enumerable;
          })), r10.push.apply(r10, n10);
        }
        return r10;
      }
      function r2(e10) {
        for (var t10 = 1; t10 < arguments.length; t10++) {
          var r10 = null != arguments[t10] ? arguments[t10] : {};
          t10 % 2 ? r1(Object(r10), true).forEach(function(t11) {
            !(function(e11, t12, r11) {
              var n10;
              (n10 = (function(e12, t13) {
                if ("object" != r0(e12) || !e12) return e12;
                var r12 = e12[Symbol.toPrimitive];
                if (void 0 !== r12) {
                  var n11 = r12.call(e12, t13 || "default");
                  if ("object" != r0(n11)) return n11;
                  throw TypeError("@@toPrimitive must return a primitive value.");
                }
                return ("string" === t13 ? String : Number)(e12);
              })(t12, "string"), (t12 = "symbol" == r0(n10) ? n10 : n10 + "") in e11) ? Object.defineProperty(e11, t12, { value: r11, enumerable: true, configurable: true, writable: true }) : e11[t12] = r11;
            })(e10, t11, r10[t11]);
          }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e10, Object.getOwnPropertyDescriptors(r10)) : r1(Object(r10)).forEach(function(t11) {
            Object.defineProperty(e10, t11, Object.getOwnPropertyDescriptor(r10, t11));
          });
        }
        return e10;
      }
      function r3(e10, t10) {
        return new Promise((r10) => {
          if (null == t10 ? void 0 : t10.aborted) return void r10();
          let n10 = setTimeout(() => {
            null == t10 || t10.removeEventListener("abort", s10), r10();
          }, e10);
          function s10() {
            clearTimeout(n10), r10();
          }
          null == t10 || t10.addEventListener("abort", s10);
        });
      }
      async function r4(e10, t10, r10, n10) {
        let s10 = 0;
        for (; ; ) {
          var i10, a2, o2, l2, c2, u2;
          let h2, d2 = r2({}, r10.headers);
          s10 > 0 && (d2["X-Retry-Count"] = String(s10));
          try {
            h2 = await e10(t10, { method: r10.method, headers: d2, body: r10.body, signal: r10.signal });
          } catch (e11) {
            if ((null == e11 ? void 0 : e11.name) === "AbortError" || (null == e11 ? void 0 : e11.code) === "ABORT_ERR" || (null == e11 ? void 0 : e11.name) === "TimeoutError" && (null == (i10 = r10.signal) ? void 0 : i10.aborted) || !rZ.includes(r10.method)) throw e11;
            if (n10 && s10 < 3) {
              let e12 = rY(s10);
              s10++, await r3(e12, r10.signal);
              continue;
            }
            throw e11;
          }
          if (l2 = r10.method, c2 = h2.status, u2 = s10, n10 && !(u2 >= 3) && rZ.includes(l2) && rQ.includes(c2) && 1) {
            let e11 = null != (a2 = null == (o2 = h2.headers) ? void 0 : o2.get("Retry-After")) ? a2 : null, t11 = null !== e11 ? 1e3 * Math.max(0, parseInt(e11, 10) || 0) : rY(s10);
            await h2.text(), s10++, await r3(t11, r10.signal);
            continue;
          }
          return h2;
        }
      }
      var r5 = class {
        constructor(e10) {
          var t10, r10, n10, s10, i10;
          this.shouldThrowOnError = false, this.retryEnabled = true, this.method = e10.method, this.url = e10.url, this.headers = new Headers(e10.headers), this.schema = e10.schema, this.body = e10.body, this.shouldThrowOnError = null != (t10 = e10.shouldThrowOnError) && t10, this.signal = e10.signal, this.isMaybeSingle = null != (r10 = e10.isMaybeSingle) && r10, this.shouldStripNulls = null != (n10 = e10.shouldStripNulls) && n10, this.urlLengthLimit = null != (s10 = e10.urlLengthLimit) ? s10 : 8e3, this.retryEnabled = null == (i10 = e10.retry) || i10, e10.fetch ? this.fetch = e10.fetch : this.fetch = fetch;
        }
        throwOnError() {
          return this.shouldThrowOnError = true, this;
        }
        stripNulls() {
          if ("text/csv" === this.headers.get("Accept")) throw Error("stripNulls() cannot be used with csv()");
          return this.shouldStripNulls = true, this;
        }
        setHeader(e10, t10) {
          return this.headers = new Headers(this.headers), this.headers.set(e10, t10), this;
        }
        retry(e10) {
          return this.retryEnabled = e10, this;
        }
        then(e10, t10) {
          var r10 = this;
          if (void 0 === this.schema || (["GET", "HEAD"].includes(this.method) ? this.headers.set("Accept-Profile", this.schema) : this.headers.set("Content-Profile", this.schema)), "GET" !== this.method && "HEAD" !== this.method && this.headers.set("Content-Type", "application/json"), this.shouldStripNulls) {
            let e11 = this.headers.get("Accept");
            "application/vnd.pgrst.object+json" === e11 ? this.headers.set("Accept", "application/vnd.pgrst.object+json;nulls=stripped") : e11 && "application/json" !== e11 || this.headers.set("Accept", "application/vnd.pgrst.array+json;nulls=stripped");
          }
          let n10 = this.fetch, s10 = (async () => {
            let e11 = {};
            r10.headers.forEach((t12, r11) => {
              e11[r11] = t12;
            });
            let t11 = await r4(n10, r10.url.toString(), { method: r10.method, headers: e11, body: JSON.stringify(r10.body, (e12, t12) => "bigint" == typeof t12 ? t12.toString() : t12), signal: r10.signal }, r10.retryEnabled);
            return await r10.processResponse(t11);
          })();
          return this.shouldThrowOnError || (s10 = s10.catch((e11) => {
            var t11, r11, n11, s11, i10, a2;
            let o2 = "", l2 = "", c2 = "", u2 = null == e11 ? void 0 : e11.cause;
            if (u2) {
              let t12 = null != (r11 = null == u2 ? void 0 : u2.message) ? r11 : "", a3 = null != (n11 = null == u2 ? void 0 : u2.code) ? n11 : "";
              o2 = `${null != (s11 = null == e11 ? void 0 : e11.name) ? s11 : "FetchError"}: ${null == e11 ? void 0 : e11.message}

Caused by: ${null != (i10 = null == u2 ? void 0 : u2.name) ? i10 : "Error"}: ${t12}`, a3 && (o2 += ` (${a3})`), (null == u2 ? void 0 : u2.stack) && (o2 += `
${u2.stack}`);
            } else o2 = null != (a2 = null == e11 ? void 0 : e11.stack) ? a2 : "";
            let h2 = this.url.toString().length;
            return (null == e11 ? void 0 : e11.name) === "AbortError" || (null == e11 ? void 0 : e11.code) === "ABORT_ERR" ? (c2 = "", l2 = "Request was aborted (timeout or manual cancellation)", h2 > this.urlLengthLimit && (l2 += `. Note: Your request URL is ${h2} characters, which may exceed server limits. If selecting many fields, consider using views. If filtering with large arrays (e.g., .in('id', [many IDs])), consider using an RPC function to pass values server-side.`)) : ((null == u2 ? void 0 : u2.name) === "HeadersOverflowError" || (null == u2 ? void 0 : u2.code) === "UND_ERR_HEADERS_OVERFLOW") && (c2 = "", l2 = "HTTP headers exceeded server limits (typically 16KB)", h2 > this.urlLengthLimit && (l2 += `. Your request URL is ${h2} characters. If selecting many fields, consider using views. If filtering with large arrays (e.g., .in('id', [200+ IDs])), consider using an RPC function instead.`)), { success: false, error: { message: `${null != (t11 = null == e11 ? void 0 : e11.name) ? t11 : "FetchError"}: ${null == e11 ? void 0 : e11.message}`, details: o2, hint: l2, code: c2 }, data: null, count: null, status: 0, statusText: "" };
          })), s10.then(e10, t10);
        }
        async processResponse(e10) {
          var t10, r10, n10, s10;
          let i10 = null, a2 = null, o2 = null, l2 = e10.status, c2 = e10.statusText;
          if (e10.ok) {
            if ("HEAD" !== this.method) {
              let t11 = await e10.text();
              if ("" === t11) ;
              else if ("text/csv" === this.headers.get("Accept")) a2 = t11;
              else if (this.headers.get("Accept") && (null == (n10 = this.headers.get("Accept")) ? void 0 : n10.includes("application/vnd.pgrst.plan+text"))) a2 = t11;
              else try {
                a2 = JSON.parse(t11);
              } catch (e11) {
                if (i10 = { message: t11 }, a2 = null, this.shouldThrowOnError) throw new rX({ message: t11, details: "", hint: "", code: "" });
              }
            }
            let u2 = null == (t10 = this.headers.get("Prefer")) ? void 0 : t10.match(/count=(exact|planned|estimated)/), h2 = null == (r10 = e10.headers.get("content-range")) ? void 0 : r10.split("/");
            if (u2 && h2 && h2.length > 1 && (o2 = parseInt(h2[1])), this.isMaybeSingle && Array.isArray(a2)) if (a2.length > 1) {
              if (i10 = { code: "PGRST116", details: `Results contain ${a2.length} rows, application/vnd.pgrst.object+json requires 1 row`, hint: null, message: "JSON object requested, multiple (or no) rows returned" }, a2 = null, o2 = null, l2 = 406, c2 = "Not Acceptable", this.shouldThrowOnError) throw new rX(r2(r2({}, i10), {}, { hint: null != (s10 = i10.hint) ? s10 : "" }));
            } else a2 = 1 === a2.length ? a2[0] : null;
          } else {
            let t11 = await e10.text();
            try {
              i10 = JSON.parse(t11), Array.isArray(i10) && 404 === e10.status && (a2 = [], i10 = null, l2 = 200, c2 = "OK");
            } catch (r11) {
              404 === e10.status && "" === t11 ? (l2 = 204, c2 = "No Content") : i10 = { message: t11 };
            }
            if (i10 && this.shouldThrowOnError) throw new rX(i10);
          }
          return { success: null === i10, error: i10, data: a2, count: o2, status: l2, statusText: c2 };
        }
        returns() {
          return this;
        }
        overrideTypes() {
          return this;
        }
      }, r6 = class extends r5 {
        throwOnError() {
          return super.throwOnError();
        }
        select(e10) {
          let t10 = false, r10 = (null != e10 ? e10 : "*").split("").map((e11) => /\s/.test(e11) && !t10 ? "" : ('"' === e11 && (t10 = !t10), e11)).join("");
          return this.url.searchParams.set("select", r10), this.headers.append("Prefer", "return=representation"), this;
        }
        order(e10, { ascending: t10 = true, nullsFirst: r10, foreignTable: n10, referencedTable: s10 = n10 } = {}) {
          let i10 = s10 ? `${s10}.order` : "order", a2 = this.url.searchParams.get(i10);
          return this.url.searchParams.set(i10, `${a2 ? `${a2},` : ""}${e10}.${t10 ? "asc" : "desc"}${void 0 === r10 ? "" : r10 ? ".nullsfirst" : ".nullslast"}`), this;
        }
        limit(e10, { foreignTable: t10, referencedTable: r10 = t10 } = {}) {
          let n10 = void 0 === r10 ? "limit" : `${r10}.limit`;
          return this.url.searchParams.set(n10, `${e10}`), this;
        }
        range(e10, t10, { foreignTable: r10, referencedTable: n10 = r10 } = {}) {
          let s10 = void 0 === n10 ? "offset" : `${n10}.offset`, i10 = void 0 === n10 ? "limit" : `${n10}.limit`;
          return this.url.searchParams.set(s10, `${e10}`), this.url.searchParams.set(i10, `${t10 - e10 + 1}`), this;
        }
        abortSignal(e10) {
          return this.signal = e10, this;
        }
        single() {
          return this.headers.set("Accept", "application/vnd.pgrst.object+json"), this;
        }
        maybeSingle() {
          return this.isMaybeSingle = true, this;
        }
        csv() {
          return this.headers.set("Accept", "text/csv"), this;
        }
        geojson() {
          return this.headers.set("Accept", "application/geo+json"), this;
        }
        explain({ analyze: e10 = false, verbose: t10 = false, settings: r10 = false, buffers: n10 = false, wal: s10 = false, format: i10 = "text" } = {}) {
          var a2;
          let o2 = [e10 ? "analyze" : null, t10 ? "verbose" : null, r10 ? "settings" : null, n10 ? "buffers" : null, s10 ? "wal" : null].filter(Boolean).join("|"), l2 = null != (a2 = this.headers.get("Accept")) ? a2 : "application/json";
          return this.headers.set("Accept", `application/vnd.pgrst.plan+${i10}; for="${l2}"; options=${o2};`), this;
        }
        rollback() {
          return this.headers.append("Prefer", "tx=rollback"), this;
        }
        returns() {
          return this;
        }
        maxAffected(e10) {
          return this.headers.append("Prefer", "handling=strict"), this.headers.append("Prefer", `max-affected=${e10}`), this;
        }
      };
      let r8 = RegExp("[,()]");
      var r9 = class extends r6 {
        throwOnError() {
          return super.throwOnError();
        }
        eq(e10, t10) {
          return this.url.searchParams.append(e10, `eq.${t10}`), this;
        }
        neq(e10, t10) {
          return this.url.searchParams.append(e10, `neq.${t10}`), this;
        }
        gt(e10, t10) {
          return this.url.searchParams.append(e10, `gt.${t10}`), this;
        }
        gte(e10, t10) {
          return this.url.searchParams.append(e10, `gte.${t10}`), this;
        }
        lt(e10, t10) {
          return this.url.searchParams.append(e10, `lt.${t10}`), this;
        }
        lte(e10, t10) {
          return this.url.searchParams.append(e10, `lte.${t10}`), this;
        }
        like(e10, t10) {
          return this.url.searchParams.append(e10, `like.${t10}`), this;
        }
        likeAllOf(e10, t10) {
          return this.url.searchParams.append(e10, `like(all).{${t10.join(",")}}`), this;
        }
        likeAnyOf(e10, t10) {
          return this.url.searchParams.append(e10, `like(any).{${t10.join(",")}}`), this;
        }
        ilike(e10, t10) {
          return this.url.searchParams.append(e10, `ilike.${t10}`), this;
        }
        ilikeAllOf(e10, t10) {
          return this.url.searchParams.append(e10, `ilike(all).{${t10.join(",")}}`), this;
        }
        ilikeAnyOf(e10, t10) {
          return this.url.searchParams.append(e10, `ilike(any).{${t10.join(",")}}`), this;
        }
        regexMatch(e10, t10) {
          return this.url.searchParams.append(e10, `match.${t10}`), this;
        }
        regexIMatch(e10, t10) {
          return this.url.searchParams.append(e10, `imatch.${t10}`), this;
        }
        is(e10, t10) {
          return this.url.searchParams.append(e10, `is.${t10}`), this;
        }
        isDistinct(e10, t10) {
          return this.url.searchParams.append(e10, `isdistinct.${t10}`), this;
        }
        in(e10, t10) {
          let r10 = Array.from(new Set(t10)).map((e11) => "string" == typeof e11 && r8.test(e11) ? `"${e11}"` : `${e11}`).join(",");
          return this.url.searchParams.append(e10, `in.(${r10})`), this;
        }
        notIn(e10, t10) {
          let r10 = Array.from(new Set(t10)).map((e11) => "string" == typeof e11 && r8.test(e11) ? `"${e11}"` : `${e11}`).join(",");
          return this.url.searchParams.append(e10, `not.in.(${r10})`), this;
        }
        contains(e10, t10) {
          return "string" == typeof t10 ? this.url.searchParams.append(e10, `cs.${t10}`) : Array.isArray(t10) ? this.url.searchParams.append(e10, `cs.{${t10.join(",")}}`) : this.url.searchParams.append(e10, `cs.${JSON.stringify(t10)}`), this;
        }
        containedBy(e10, t10) {
          return "string" == typeof t10 ? this.url.searchParams.append(e10, `cd.${t10}`) : Array.isArray(t10) ? this.url.searchParams.append(e10, `cd.{${t10.join(",")}}`) : this.url.searchParams.append(e10, `cd.${JSON.stringify(t10)}`), this;
        }
        rangeGt(e10, t10) {
          return this.url.searchParams.append(e10, `sr.${t10}`), this;
        }
        rangeGte(e10, t10) {
          return this.url.searchParams.append(e10, `nxl.${t10}`), this;
        }
        rangeLt(e10, t10) {
          return this.url.searchParams.append(e10, `sl.${t10}`), this;
        }
        rangeLte(e10, t10) {
          return this.url.searchParams.append(e10, `nxr.${t10}`), this;
        }
        rangeAdjacent(e10, t10) {
          return this.url.searchParams.append(e10, `adj.${t10}`), this;
        }
        overlaps(e10, t10) {
          return "string" == typeof t10 ? this.url.searchParams.append(e10, `ov.${t10}`) : this.url.searchParams.append(e10, `ov.{${t10.join(",")}}`), this;
        }
        textSearch(e10, t10, { config: r10, type: n10 } = {}) {
          let s10 = "";
          "plain" === n10 ? s10 = "pl" : "phrase" === n10 ? s10 = "ph" : "websearch" === n10 && (s10 = "w");
          let i10 = void 0 === r10 ? "" : `(${r10})`;
          return this.url.searchParams.append(e10, `${s10}fts${i10}.${t10}`), this;
        }
        match(e10) {
          return Object.entries(e10).filter(([e11, t10]) => void 0 !== t10).forEach(([e11, t10]) => {
            this.url.searchParams.append(e11, `eq.${t10}`);
          }), this;
        }
        not(e10, t10, r10) {
          return this.url.searchParams.append(e10, `not.${t10}.${r10}`), this;
        }
        or(e10, { foreignTable: t10, referencedTable: r10 = t10 } = {}) {
          let n10 = r10 ? `${r10}.or` : "or";
          return this.url.searchParams.append(n10, `(${e10})`), this;
        }
        filter(e10, t10, r10) {
          return this.url.searchParams.append(e10, `${t10}.${r10}`), this;
        }
      }, r7 = class {
        constructor(e10, { headers: t10 = {}, schema: r10, fetch: n10, urlLengthLimit: s10 = 8e3, retry: i10 }) {
          this.url = e10, this.headers = new Headers(t10), this.schema = r10, this.fetch = n10, this.urlLengthLimit = s10, this.retry = i10;
        }
        cloneRequestState() {
          return { url: new URL(this.url.toString()), headers: new Headers(this.headers) };
        }
        select(e10, t10) {
          let { head: r10 = false, count: n10 } = null != t10 ? t10 : {}, s10 = false, i10 = (null != e10 ? e10 : "*").split("").map((e11) => /\s/.test(e11) && !s10 ? "" : ('"' === e11 && (s10 = !s10), e11)).join(""), { url: a2, headers: o2 } = this.cloneRequestState();
          return a2.searchParams.set("select", i10), n10 && o2.append("Prefer", `count=${n10}`), new r9({ method: r10 ? "HEAD" : "GET", url: a2, headers: o2, schema: this.schema, fetch: this.fetch, urlLengthLimit: this.urlLengthLimit, retry: this.retry });
        }
        insert(e10, { count: t10, defaultToNull: r10 = true } = {}) {
          var n10;
          let { url: s10, headers: i10 } = this.cloneRequestState();
          if (t10 && i10.append("Prefer", `count=${t10}`), r10 || i10.append("Prefer", "missing=default"), Array.isArray(e10)) {
            let t11 = e10.reduce((e11, t12) => e11.concat(Object.keys(t12)), []);
            if (t11.length > 0) {
              let e11 = [...new Set(t11)].map((e12) => `"${e12}"`);
              s10.searchParams.set("columns", e11.join(","));
            }
          }
          return new r9({ method: "POST", url: s10, headers: i10, schema: this.schema, body: e10, fetch: null != (n10 = this.fetch) ? n10 : fetch, urlLengthLimit: this.urlLengthLimit, retry: this.retry });
        }
        upsert(e10, { onConflict: t10, ignoreDuplicates: r10 = false, count: n10, defaultToNull: s10 = true } = {}) {
          var i10;
          let { url: a2, headers: o2 } = this.cloneRequestState();
          if (o2.append("Prefer", `resolution=${r10 ? "ignore" : "merge"}-duplicates`), void 0 !== t10 && a2.searchParams.set("on_conflict", t10), n10 && o2.append("Prefer", `count=${n10}`), s10 || o2.append("Prefer", "missing=default"), Array.isArray(e10)) {
            let t11 = e10.reduce((e11, t12) => e11.concat(Object.keys(t12)), []);
            if (t11.length > 0) {
              let e11 = [...new Set(t11)].map((e12) => `"${e12}"`);
              a2.searchParams.set("columns", e11.join(","));
            }
          }
          return new r9({ method: "POST", url: a2, headers: o2, schema: this.schema, body: e10, fetch: null != (i10 = this.fetch) ? i10 : fetch, urlLengthLimit: this.urlLengthLimit, retry: this.retry });
        }
        update(e10, { count: t10 } = {}) {
          var r10;
          let { url: n10, headers: s10 } = this.cloneRequestState();
          return t10 && s10.append("Prefer", `count=${t10}`), new r9({ method: "PATCH", url: n10, headers: s10, schema: this.schema, body: e10, fetch: null != (r10 = this.fetch) ? r10 : fetch, urlLengthLimit: this.urlLengthLimit, retry: this.retry });
        }
        delete({ count: e10 } = {}) {
          var t10;
          let { url: r10, headers: n10 } = this.cloneRequestState();
          return e10 && n10.append("Prefer", `count=${e10}`), new r9({ method: "DELETE", url: r10, headers: n10, schema: this.schema, fetch: null != (t10 = this.fetch) ? t10 : fetch, urlLengthLimit: this.urlLengthLimit, retry: this.retry });
        }
      };
      function ne(e10, t10, r10) {
        var n10;
        return { success: false, error: new rX({ message: `${null != (n10 = null == e10 ? void 0 : e10.name) ? n10 : "FetchError"}: ${null == e10 ? void 0 : e10.message}`, details: "", hint: "", code: "" }), data: null, count: null, status: t10, statusText: r10 };
      }
      var nt = class e10 {
        constructor(e11, { headers: t10 = {}, schema: r10, fetch: n10, timeout: s10, urlLengthLimit: i10 = 8e3, retry: a2, wrapFetch: o2 } = {}) {
          this.url = e11, this.headers = new Headers(t10), this.schemaName = r10, this.urlLengthLimit = i10, this.timeout = s10, this.wrapFetch = o2, this.baseFetch = null != n10 ? n10 : globalThis.fetch, this.fetch = this.baseFetch ? this.decorateFetch(this.baseFetch) : void 0, this.retry = a2;
        }
        decorateFetch(e11) {
          var t10, r10;
          return t10 = this.wrapFetch ? this.wrapFetch(e11) : e11, void 0 === (r10 = this.timeout) || r10 <= 0 ? t10 : (e12, n10) => {
            let s10 = new AbortController(), i10 = setTimeout(() => s10.abort(), r10), a2 = null == n10 ? void 0 : n10.signal;
            if (a2) {
              if (a2.aborted) return clearTimeout(i10), t10(e12, n10);
              let r11 = () => {
                clearTimeout(i10), s10.abort();
              };
              return a2.addEventListener("abort", r11, { once: true }), t10(e12, r2(r2({}, n10), {}, { signal: s10.signal })).finally(() => {
                clearTimeout(i10), a2.removeEventListener("abort", r11);
              });
            }
            return t10(e12, r2(r2({}, n10), {}, { signal: s10.signal })).finally(() => clearTimeout(i10));
          };
        }
        from(e11, t10) {
          var r10, n10;
          if (!e11 || "string" != typeof e11 || "" === e11.trim()) throw Error("Invalid relation name: relation must be a non-empty string.");
          return new r7(new URL(`${this.url}/${e11}`), { headers: new Headers(this.headers), schema: this.schemaName, fetch: (null == t10 ? void 0 : t10.fetch) ? this.decorateFetch(t10.fetch) : this.fetch, urlLengthLimit: null != (r10 = null == t10 ? void 0 : t10.urlLengthLimit) ? r10 : this.urlLengthLimit, retry: null != (n10 = null == t10 ? void 0 : t10.retry) ? n10 : this.retry });
        }
        schema(t10) {
          return new e10(this.url, { headers: this.headers, schema: t10, fetch: this.baseFetch, timeout: this.timeout, wrapFetch: this.wrapFetch, urlLengthLimit: this.urlLengthLimit, retry: this.retry });
        }
        async getOpenApiSpec() {
          var e11, t10;
          let r10, n10, s10 = new Headers(this.headers);
          s10.set("Accept", "application/openapi+json"), this.schemaName && s10.set("Accept-Profile", this.schemaName);
          let i10 = {};
          s10.forEach((e12, t11) => {
            i10[t11] = e12;
          });
          let a2 = null != (e11 = this.fetch) ? e11 : globalThis.fetch;
          try {
            r10 = await r4(a2, `${this.url}/`, { method: "GET", headers: i10 }, null == (t10 = this.retry) || t10);
          } catch (e12) {
            return ne(e12, 0, "");
          }
          try {
            n10 = await r10.text();
          } catch (e12) {
            return ne(e12, r10.status, r10.statusText);
          }
          if (r10.ok) try {
            return { success: true, error: null, data: JSON.parse(n10), count: null, status: r10.status, statusText: r10.statusText };
          } catch (e12) {
          }
          return { success: false, error: (function(e12, t11) {
            try {
              let t12 = JSON.parse(e12);
              if (t12 && "object" == typeof t12 && !Array.isArray(t12)) {
                var r11, n11, s11, i11;
                return new rX({ message: String(null != (r11 = t12.message) ? r11 : e12), details: null != (n11 = t12.details) ? n11 : "", hint: null != (s11 = t12.hint) ? s11 : "", code: null != (i11 = t12.code) ? i11 : "" });
              }
            } catch (e13) {
            }
            return new rX({ message: e12 || t11, details: "", hint: "", code: "" });
          })(n10, r10.statusText), data: null, count: null, status: r10.status, statusText: r10.statusText };
        }
        rpc(e11, t10 = {}, { head: r10 = false, get: n10 = false, count: s10 } = {}) {
          var i10;
          let a2, o2, l2 = new URL(`${this.url}/rpc/${e11}`), c2 = (e12) => null !== e12 && "object" == typeof e12 && (!Array.isArray(e12) || e12.some(c2)), u2 = r10 && Object.values(t10).some(c2);
          u2 ? (a2 = "POST", o2 = t10) : r10 || n10 ? (a2 = r10 ? "HEAD" : "GET", Object.entries(t10).filter(([e12, t11]) => void 0 !== t11).map(([e12, t11]) => [e12, Array.isArray(t11) ? `{${t11.join(",")}}` : `${t11}`]).forEach(([e12, t11]) => {
            l2.searchParams.append(e12, t11);
          })) : (a2 = "POST", o2 = t10);
          let h2 = new Headers(this.headers);
          return u2 ? h2.set("Prefer", s10 ? `count=${s10},return=minimal` : "return=minimal") : s10 && h2.set("Prefer", `count=${s10}`), new r9({ method: a2, url: l2, headers: h2, schema: this.schemaName, body: o2, fetch: null != (i10 = this.fetch) ? i10 : fetch, urlLengthLimit: this.urlLengthLimit, retry: this.retry });
        }
      };
      let nr = class {
        static detectEnvironment() {
          var t10;
          if ("u" > typeof WebSocket) return { type: "native", wsConstructor: WebSocket };
          let r10 = globalThis;
          if ("u" > typeof globalThis && void 0 !== r10.WebSocket) return { type: "native", wsConstructor: r10.WebSocket };
          let n10 = e.g;
          if (n10 && void 0 !== n10.WebSocket) return { type: "native", wsConstructor: n10.WebSocket };
          if ("u" > typeof globalThis && void 0 !== r10.WebSocketPair && void 0 === globalThis.WebSocket) return { type: "cloudflare", error: "Cloudflare Workers detected. WebSocket clients are not supported in Cloudflare Workers.", workaround: "Use Cloudflare Workers WebSocket API for server-side WebSocket handling, or deploy to a different runtime." };
          if ("u" > typeof globalThis && r10.EdgeRuntime || "u" > typeof navigator && (null == (t10 = navigator.userAgent) ? void 0 : t10.includes("Vercel-Edge"))) return { type: "unsupported", error: "Edge runtime detected (Vercel Edge/Netlify Edge). WebSockets are not supported in edge functions.", workaround: "Use serverless functions or a different deployment target for WebSocket functionality." };
          let s10 = globalThis.process;
          if (s10) {
            let e10 = s10.versions;
            if (e10 && e10.node) return { type: "unsupported", error: "Node.js detected but native WebSocket not found.", workaround: "Ensure you are running Node.js 22+ or provide a WebSocket implementation via the transport option." };
          }
          return { type: "unsupported", error: "Unknown JavaScript runtime without WebSocket support.", workaround: "Ensure you're running in a supported environment (browser, Node.js, Deno) or provide a custom WebSocket implementation." };
        }
        static getWebSocketConstructor() {
          let e10 = this.detectEnvironment();
          if (e10.wsConstructor) return e10.wsConstructor;
          let t10 = e10.error || "WebSocket not supported in this environment.";
          throw e10.workaround && (t10 += `

Suggested solution: ${e10.workaround}`), Error(t10);
        }
        static isWebSocketSupported() {
          try {
            let e10 = this.detectEnvironment();
            return "native" === e10.type;
          } catch (e10) {
            return false;
          }
        }
      }, nn = "1.0.0", ns = "2.0.0", ni = "errored", na = "joined", no = { close: "phx_close", error: "phx_error", join: "phx_join", reply: "phx_reply", leave: "phx_leave", access_token: "access_token" };
      class nl {
        constructor(e10) {
          this.HEADER_LENGTH = 1, this.USER_BROADCAST_PUSH_META_LENGTH = 6, this.KINDS = { userBroadcastPush: 3, userBroadcast: 4 }, this.BINARY_ENCODING = 0, this.JSON_ENCODING = 1, this.BROADCAST_EVENT = "broadcast", this.allowedMetadataKeys = nl.DEFAULT_METADATA_KEYS, this.allowedMetadataKeys = null != e10 ? e10 : nl.DEFAULT_METADATA_KEYS;
        }
        encode(e10, t10) {
          return e10.event !== this.BROADCAST_EVENT || e10.payload instanceof ArrayBuffer || "string" != typeof e10.payload.event ? t10(JSON.stringify([e10.join_ref, e10.ref, e10.topic, e10.event, e10.payload])) : t10(this._binaryEncodeUserBroadcastPush(e10));
        }
        _binaryEncodeUserBroadcastPush(e10) {
          var t10;
          return this._isArrayBuffer(null == (t10 = e10.payload) ? void 0 : t10.payload) ? this._encodeBinaryUserBroadcastPush(e10) : this._encodeJsonUserBroadcastPush(e10);
        }
        _encodeBinaryUserBroadcastPush(e10) {
          var t10, r10;
          let n10 = null != (r10 = null == (t10 = e10.payload) ? void 0 : t10.payload) ? r10 : new ArrayBuffer(0);
          return this._encodeUserBroadcastPush(e10, this.BINARY_ENCODING, n10);
        }
        _encodeJsonUserBroadcastPush(e10) {
          var t10, r10;
          let n10 = null != (r10 = null == (t10 = e10.payload) ? void 0 : t10.payload) ? r10 : {}, s10 = new TextEncoder().encode(JSON.stringify(n10)).buffer;
          return this._encodeUserBroadcastPush(e10, this.JSON_ENCODING, s10);
        }
        _encodeUserBroadcastPush(e10, t10, r10) {
          let n10 = new TextEncoder(), s10 = n10.encode(e10.topic), i10 = n10.encode(null != (g2 = e10.ref) ? g2 : ""), a2 = n10.encode(null != (m2 = e10.join_ref) ? m2 : ""), o2 = n10.encode(e10.payload.event), l2 = this.allowedMetadataKeys ? this._pick(e10.payload, this.allowedMetadataKeys) : {}, c2 = n10.encode(0 === Object.keys(l2).length ? "" : JSON.stringify(l2));
          if (a2.length > 255) throw Error(`joinRef length ${a2.length} exceeds maximum of 255`);
          if (i10.length > 255) throw Error(`ref length ${i10.length} exceeds maximum of 255`);
          if (s10.length > 255) throw Error(`topic length ${s10.length} exceeds maximum of 255`);
          if (o2.length > 255) throw Error(`userEvent length ${o2.length} exceeds maximum of 255`);
          if (c2.length > 255) throw Error(`metadata length ${c2.length} exceeds maximum of 255`);
          let u2 = this.USER_BROADCAST_PUSH_META_LENGTH + a2.length + i10.length + s10.length + o2.length + c2.length, h2 = new ArrayBuffer(this.HEADER_LENGTH + u2), d2 = new DataView(h2), p2 = new Uint8Array(h2), f2 = 0;
          d2.setUint8(f2++, this.KINDS.userBroadcastPush), d2.setUint8(f2++, a2.length), d2.setUint8(f2++, i10.length), d2.setUint8(f2++, s10.length), d2.setUint8(f2++, o2.length), d2.setUint8(f2++, c2.length), d2.setUint8(f2++, t10), p2.set(a2, f2), f2 += a2.length, p2.set(i10, f2), f2 += i10.length, p2.set(s10, f2), f2 += s10.length, p2.set(o2, f2), f2 += o2.length, p2.set(c2, f2), f2 += c2.length;
          var g2, m2, y2 = new Uint8Array(h2.byteLength + r10.byteLength);
          return y2.set(new Uint8Array(h2), 0), y2.set(new Uint8Array(r10), h2.byteLength), y2.buffer;
        }
        decode(e10, t10) {
          if (this._isArrayBuffer(e10)) return t10(this._binaryDecode(e10));
          if ("string" == typeof e10) {
            let [r10, n10, s10, i10, a2] = JSON.parse(e10);
            return t10({ join_ref: r10, ref: n10, topic: s10, event: i10, payload: a2 });
          }
          return t10({});
        }
        _binaryDecode(e10) {
          let t10 = new DataView(e10), r10 = t10.getUint8(0), n10 = new TextDecoder();
          if (r10 === this.KINDS.userBroadcast) return this._decodeUserBroadcast(e10, t10, n10);
        }
        _decodeUserBroadcast(e10, t10, r10) {
          let n10 = t10.getUint8(1), s10 = t10.getUint8(2), i10 = t10.getUint8(3), a2 = t10.getUint8(4), o2 = this.HEADER_LENGTH + 4, l2 = r10.decode(e10.slice(o2, o2 + n10));
          o2 += n10;
          let c2 = r10.decode(e10.slice(o2, o2 + s10));
          o2 += s10;
          let u2 = r10.decode(e10.slice(o2, o2 + i10));
          o2 += i10;
          let h2 = e10.slice(o2, e10.byteLength), d2 = a2 === this.JSON_ENCODING ? JSON.parse(r10.decode(h2)) : h2, p2 = { type: this.BROADCAST_EVENT, event: c2, payload: d2 };
          return i10 > 0 && (p2.meta = JSON.parse(u2)), { join_ref: null, ref: null, topic: l2, event: this.BROADCAST_EVENT, payload: p2 };
        }
        _isArrayBuffer(e10) {
          var t10;
          return e10 instanceof ArrayBuffer || (null == (t10 = null == e10 ? void 0 : e10.constructor) ? void 0 : t10.name) === "ArrayBuffer";
        }
        _pick(e10, t10) {
          return e10 && "object" == typeof e10 ? Object.fromEntries(Object.entries(e10).filter(([e11]) => t10.includes(e11))) : {};
        }
      }
      nl.DEFAULT_METADATA_KEYS = ["persist"], (eh = eb || (eb = {})).abstime = "abstime", eh.bool = "bool", eh.date = "date", eh.daterange = "daterange", eh.float4 = "float4", eh.float8 = "float8", eh.int2 = "int2", eh.int4 = "int4", eh.int4range = "int4range", eh.int8 = "int8", eh.int8range = "int8range", eh.json = "json", eh.jsonb = "jsonb", eh.money = "money", eh.numeric = "numeric", eh.oid = "oid", eh.reltime = "reltime", eh.text = "text", eh.time = "time", eh.timestamp = "timestamp", eh.timestamptz = "timestamptz", eh.timetz = "timetz", eh.tsrange = "tsrange", eh.tstzrange = "tstzrange";
      let nc = (e10, t10, r10 = {}) => {
        var n10;
        let s10 = null != (n10 = r10.skipTypes) ? n10 : [];
        return t10 ? Object.keys(t10).reduce((r11, n11) => (r11[n11] = nu(n11, e10, t10, s10), r11), {}) : {};
      }, nu = (e10, t10, r10, n10) => {
        let s10 = t10.find((t11) => t11.name === e10), i10 = null == s10 ? void 0 : s10.type, a2 = r10[e10];
        return i10 && !n10.includes(i10) ? nh(i10, a2) : nd(a2);
      }, nh = (e10, t10) => {
        if ("_" === e10.charAt(0)) return nm(t10, e10.slice(1, e10.length));
        switch (e10) {
          case eb.bool:
            return np(t10);
          case eb.float4:
          case eb.float8:
          case eb.int2:
          case eb.int4:
          case eb.int8:
          case eb.numeric:
          case eb.oid:
            return nf(t10);
          case eb.json:
          case eb.jsonb:
            return ng(t10);
          case eb.timestamp:
            return ny(t10);
          case eb.abstime:
          case eb.date:
          case eb.daterange:
          case eb.int4range:
          case eb.int8range:
          case eb.money:
          case eb.reltime:
          case eb.text:
          case eb.time:
          case eb.timestamptz:
          case eb.timetz:
          case eb.tsrange:
          case eb.tstzrange:
          default:
            return nd(t10);
        }
      }, nd = (e10) => e10, np = (e10) => {
        switch (e10) {
          case "t":
            return true;
          case "f":
            return false;
          default:
            return e10;
        }
      }, nf = (e10) => {
        if ("string" == typeof e10) {
          let t10 = parseFloat(e10);
          if (!Number.isNaN(t10)) return t10;
        }
        return e10;
      }, ng = (e10) => {
        if ("string" == typeof e10) try {
          return JSON.parse(e10);
        } catch (e11) {
        }
        return e10;
      }, nm = (e10, t10) => {
        if ("string" != typeof e10) return e10;
        let r10 = e10.length - 1, n10 = e10[r10];
        if ("{" === e10[0] && "}" === n10) {
          let n11, s10 = e10.slice(1, r10);
          try {
            n11 = JSON.parse("[" + s10 + "]");
          } catch (e11) {
            n11 = s10 ? s10.split(",") : [];
          }
          return n11.map((e11) => nh(t10, e11));
        }
        return e10;
      }, ny = (e10) => "string" == typeof e10 ? e10.replace(" ", "T") : e10, nb = (e10) => {
        let t10 = new URL(e10);
        return t10.protocol = t10.protocol.replace(/^ws/i, "http"), t10.pathname = t10.pathname.replace(/\/+$/, "").replace(/\/socket\/websocket$/i, "").replace(/\/socket$/i, "").replace(/\/websocket$/i, ""), "" === t10.pathname || "/" === t10.pathname ? t10.pathname = "/api/broadcast" : t10.pathname = t10.pathname + "/api/broadcast", t10.href;
      };
      var nv = (e10) => "function" == typeof e10 ? e10 : function() {
        return e10;
      }, nw = ("u" > typeof self ? self : null) || globalThis, n_ = "closed", nS = "errored", nE = "joined", nk = "joining", nT = "leaving", nR = "phx_close", nP = "phx_error", nx = "phx_reply", nA = "phx_leave", nO = "websocket", nC = "base64url.bearer.phx.", nI = class {
        constructor(e10, t10, r10, n10) {
          this.channel = e10, this.event = t10, this.payload = r10 || function() {
            return {};
          }, this.receivedResp = null, this.timeout = n10, this.timeoutTimer = null, this.recHooks = [], this.sent = false, this.ref = void 0;
        }
        resend(e10) {
          this.timeout = e10, this.reset(), this.send();
        }
        send() {
          this.hasReceived("timeout") || (this.startTimeout(), this.sent = true, this.channel.socket.push({ topic: this.channel.topic, event: this.event, payload: this.payload(), ref: this.ref, join_ref: this.channel.joinRef() }));
        }
        receive(e10, t10) {
          return this.hasReceived(e10) && t10(this.receivedResp.response), this.recHooks.push({ status: e10, callback: t10 }), this;
        }
        reset() {
          this.cancelRefEvent(), this.ref = null, this.refEvent = null, this.receivedResp = null, this.sent = false;
        }
        destroy() {
          this.cancelRefEvent(), this.cancelTimeout();
        }
        matchReceive({ status: e10, response: t10, _ref: r10 }) {
          this.recHooks.filter((t11) => t11.status === e10).forEach((e11) => e11.callback(t10));
        }
        cancelRefEvent() {
          this.refEvent && this.channel.off(this.refEvent);
        }
        cancelTimeout() {
          clearTimeout(this.timeoutTimer), this.timeoutTimer = null;
        }
        startTimeout() {
          this.timeoutTimer && this.cancelTimeout(), this.ref = this.channel.socket.makeRef(), this.refEvent = this.channel.replyEventName(this.ref), this.channel.on(this.refEvent, (e10) => {
            this.cancelRefEvent(), this.cancelTimeout(), this.receivedResp = e10, this.matchReceive(e10);
          }), this.timeoutTimer = setTimeout(() => {
            this.trigger("timeout", {});
          }, this.timeout);
        }
        hasReceived(e10) {
          return this.receivedResp && this.receivedResp.status === e10;
        }
        trigger(e10, t10) {
          this.channel.trigger(this.refEvent, { status: e10, response: t10 });
        }
      }, nN = class {
        constructor(e10, t10) {
          this.callback = e10, this.timerCalc = t10, this.timer = void 0, this.tries = 0;
        }
        reset() {
          this.tries = 0, clearTimeout(this.timer);
        }
        scheduleTimeout() {
          clearTimeout(this.timer), this.timer = setTimeout(() => {
            this.tries = this.tries + 1, this.callback();
          }, this.timerCalc(this.tries + 1));
        }
      }, nj = class {
        constructor(e10, t10, r10) {
          this.state = n_, this.topic = e10, this.params = nv(t10 || {}), this.socket = r10, this.bindings = [], this.bindingRef = 0, this.timeout = this.socket.timeout, this.joinedOnce = false, this.joinPush = new nI(this, "phx_join", this.params, this.timeout), this.pushBuffer = [], this.stateChangeRefs = [], this.rejoinTimer = new nN(() => {
            this.socket.isConnected() && this.rejoin();
          }, this.socket.rejoinAfterMs), this.stateChangeRefs.push(this.socket.onError(() => this.rejoinTimer.reset())), this.stateChangeRefs.push(this.socket.onOpen(() => {
            this.rejoinTimer.reset(), this.isErrored() && this.rejoin();
          })), this.joinPush.receive("ok", () => {
            this.state = nE, this.rejoinTimer.reset(), this.pushBuffer.forEach((e11) => e11.send()), this.pushBuffer = [];
          }), this.joinPush.receive("error", (e11) => {
            this.state = nS, this.socket.hasLogger() && this.socket.log("channel", `error ${this.topic}`, e11), this.socket.isConnected() && this.rejoinTimer.scheduleTimeout();
          }), this.onClose(() => {
            this.rejoinTimer.reset(), this.socket.hasLogger() && this.socket.log("channel", `close ${this.topic}`), this.state = n_, this.socket.remove(this);
          }), this.onError((e11) => {
            this.socket.hasLogger() && this.socket.log("channel", `error ${this.topic}`, e11), this.isJoining() && this.joinPush.reset(), this.state = nS, this.socket.isConnected() && this.rejoinTimer.scheduleTimeout();
          }), this.joinPush.receive("timeout", () => {
            this.socket.hasLogger() && this.socket.log("channel", `timeout ${this.topic}`, this.joinPush.timeout), new nI(this, nA, nv({}), this.timeout).send(), this.state = nS, this.joinPush.reset(), this.socket.isConnected() && this.rejoinTimer.scheduleTimeout();
          }), this.on(nx, (e11, t11) => {
            this.trigger(this.replyEventName(t11), e11);
          });
        }
        join(e10 = this.timeout) {
          if (!this.joinedOnce) return this.timeout = e10, this.joinedOnce = true, this.rejoin(), this.joinPush;
          throw Error("tried to join multiple times. 'join' can only be called a single time per channel instance");
        }
        teardown() {
          this.pushBuffer.forEach((e10) => e10.destroy()), this.pushBuffer = [], this.rejoinTimer.reset(), this.joinPush.destroy(), this.state = n_, this.bindings = [];
        }
        onClose(e10) {
          this.on(nR, e10);
        }
        onError(e10) {
          return this.on(nP, (t10) => e10(t10));
        }
        on(e10, t10) {
          let r10 = this.bindingRef++;
          return this.bindings.push({ event: e10, ref: r10, callback: t10 }), r10;
        }
        off(e10, t10) {
          this.bindings = this.bindings.filter((r10) => r10.event !== e10 || void 0 !== t10 && t10 !== r10.ref);
        }
        canPush() {
          return this.socket.isConnected() && this.isJoined();
        }
        push(e10, t10, r10 = this.timeout) {
          if (t10 = t10 || {}, !this.joinedOnce) throw Error(`tried to push '${e10}' to '${this.topic}' before joining. Use channel.join() before pushing events`);
          let n10 = new nI(this, e10, function() {
            return t10;
          }, r10);
          return this.canPush() ? n10.send() : (n10.startTimeout(), this.pushBuffer.push(n10)), n10;
        }
        leave(e10 = this.timeout) {
          this.rejoinTimer.reset(), this.joinPush.cancelTimeout(), this.state = nT;
          let t10 = () => {
            this.socket.hasLogger() && this.socket.log("channel", `leave ${this.topic}`), this.trigger(nR, "leave");
          }, r10 = new nI(this, nA, nv({}), e10);
          return r10.receive("ok", () => t10()).receive("timeout", () => t10()), r10.send(), this.canPush() || r10.trigger("ok", {}), r10;
        }
        onMessage(e10, t10, r10) {
          return t10;
        }
        filterBindings(e10, t10, r10) {
          return true;
        }
        isMember(e10, t10, r10, n10) {
          return this.topic === e10 && (!n10 || n10 === this.joinRef() || (this.socket.hasLogger() && this.socket.log("channel", "dropping outdated message", { topic: e10, event: t10, payload: r10, joinRef: n10 }), false));
        }
        joinRef() {
          return this.joinPush.ref;
        }
        rejoin(e10 = this.timeout) {
          this.isLeaving() || (this.socket.leaveOpenTopic(this.topic), this.state = nk, this.joinPush.resend(e10));
        }
        trigger(e10, t10, r10, n10) {
          let s10 = this.onMessage(e10, t10, r10, n10);
          if (t10 && !s10) throw Error("channel onMessage callbacks must return the payload, modified or unmodified");
          let i10 = this.bindings.filter((n11) => n11.event === e10 && this.filterBindings(n11, t10, r10));
          for (let e11 = 0; e11 < i10.length; e11++) i10[e11].callback(s10, r10, n10 || this.joinRef());
        }
        replyEventName(e10) {
          return `chan_reply_${e10}`;
        }
        isClosed() {
          return this.state === n_;
        }
        isErrored() {
          return this.state === nS;
        }
        isJoined() {
          return this.state === nE;
        }
        isJoining() {
          return this.state === nk;
        }
        isLeaving() {
          return this.state === nT;
        }
      }, n$ = class {
        static request(e10, t10, r10, n10, s10, i10, a2) {
          if (nw.XDomainRequest) {
            let r11 = new nw.XDomainRequest();
            return this.xdomainRequest(r11, e10, t10, n10, s10, i10, a2);
          }
          if (nw.XMLHttpRequest) {
            let o2 = new nw.XMLHttpRequest();
            return this.xhrRequest(o2, e10, t10, r10, n10, s10, i10, a2);
          }
          if (nw.fetch && nw.AbortController) return this.fetchRequest(e10, t10, r10, n10, s10, i10, a2);
          throw Error("No suitable XMLHttpRequest implementation found");
        }
        static fetchRequest(e10, t10, r10, n10, s10, i10, a2) {
          let o2 = { method: e10, headers: r10, body: n10 }, l2 = null;
          return s10 && (l2 = new AbortController(), setTimeout(() => l2.abort(), s10), o2.signal = l2.signal), nw.fetch(t10, o2).then((e11) => e11.text()).then((e11) => this.parseJSON(e11)).then((e11) => a2 && a2(e11)).catch((e11) => {
            "AbortError" === e11.name && i10 ? i10() : a2 && a2(null);
          }), l2;
        }
        static xdomainRequest(e10, t10, r10, n10, s10, i10, a2) {
          return e10.timeout = s10, e10.open(t10, r10), e10.onload = () => {
            let t11 = this.parseJSON(e10.responseText);
            a2 && a2(t11);
          }, i10 && (e10.ontimeout = i10), e10.onprogress = () => {
          }, e10.send(n10), e10;
        }
        static xhrRequest(e10, t10, r10, n10, s10, i10, a2, o2) {
          for (let [s11, a3] of (e10.open(t10, r10, true), e10.timeout = i10, Object.entries(n10))) e10.setRequestHeader(s11, a3);
          return e10.onerror = () => o2 && o2(null), e10.onreadystatechange = () => {
            4 === e10.readyState && o2 && o2(this.parseJSON(e10.responseText));
          }, a2 && (e10.ontimeout = a2), e10.send(s10), e10;
        }
        static parseJSON(e10) {
          if (!e10 || "" === e10) return null;
          try {
            return JSON.parse(e10);
          } catch {
            return console && console.log("failed to parse JSON response", e10), null;
          }
        }
        static serialize(e10, t10) {
          let r10 = [];
          for (var n10 in e10) {
            if (!Object.prototype.hasOwnProperty.call(e10, n10)) continue;
            let s10 = t10 ? `${t10}[${n10}]` : n10, i10 = e10[n10];
            "object" == typeof i10 ? r10.push(this.serialize(i10, s10)) : r10.push(encodeURIComponent(s10) + "=" + encodeURIComponent(i10));
          }
          return r10.join("&");
        }
        static appendParams(e10, t10) {
          if (0 === Object.keys(t10).length) return e10;
          let r10 = e10.match(/\?/) ? "&" : "?";
          return `${e10}${r10}${this.serialize(t10)}`;
        }
      }, nL = class {
        constructor(e10, t10) {
          t10 && 2 === t10.length && t10[1].startsWith(nC) && (this.authToken = atob(t10[1].slice(nC.length))), this.endPoint = null, this.token = null, this.skipHeartbeat = true, this.reqs = /* @__PURE__ */ new Set(), this.awaitingBatchAck = false, this.currentBatch = null, this.currentBatchTimer = null, this.batchBuffer = [], this.onopen = function() {
          }, this.onerror = function() {
          }, this.onmessage = function() {
          }, this.onclose = function() {
          }, this.pollEndpoint = this.normalizeEndpoint(e10), this.readyState = 0, setTimeout(() => this.poll(), 0);
        }
        normalizeEndpoint(e10) {
          return e10.replace("ws://", "http://").replace("wss://", "https://").replace(RegExp("(.*)/" + nO), "$1/longpoll");
        }
        endpointURL() {
          return n$.appendParams(this.pollEndpoint, { token: this.token });
        }
        closeAndRetry(e10, t10, r10) {
          this.close(e10, t10, r10), this.readyState = 0;
        }
        ontimeout() {
          this.onerror("timeout"), this.closeAndRetry(1005, "timeout", false);
        }
        isActive() {
          return 1 === this.readyState || 0 === this.readyState;
        }
        poll() {
          let e10 = { Accept: "application/json" };
          this.authToken && (e10["X-Phoenix-AuthToken"] = this.authToken), this.ajax("GET", e10, null, () => this.ontimeout(), (e11) => {
            if (e11) {
              var { status: t10, token: r10, messages: n10 } = e11;
              if (410 === t10 && null !== this.token) {
                this.onerror(410), this.closeAndRetry(3410, "session_gone", false);
                return;
              }
              this.token = r10;
            } else t10 = 0;
            switch (t10) {
              case 200:
                n10.forEach((e12) => {
                  setTimeout(() => this.onmessage({ data: e12 }), 0);
                }), this.poll();
                break;
              case 204:
                this.poll();
                break;
              case 410:
                this.readyState = 1, this.onopen({}), this.poll();
                break;
              case 403:
                this.onerror(403), this.close(1008, "forbidden", false);
                break;
              case 0:
              case 500:
                this.onerror(500), this.closeAndRetry(1011, "internal server error", 500);
                break;
              default:
                throw Error(`unhandled poll status ${t10}`);
            }
          });
        }
        send(e10) {
          "string" != typeof e10 && (e10 = ((e11) => {
            let t10 = "", r10 = new Uint8Array(e11), n10 = r10.byteLength;
            for (let e12 = 0; e12 < n10; e12++) t10 += String.fromCharCode(r10[e12]);
            return btoa(t10);
          })(e10)), this.currentBatch ? this.currentBatch.push(e10) : this.awaitingBatchAck ? this.batchBuffer.push(e10) : (this.currentBatch = [e10], this.currentBatchTimer = setTimeout(() => {
            this.batchSend(this.currentBatch), this.currentBatch = null;
          }, 0));
        }
        batchSend(e10, t10 = 0) {
          this.awaitingBatchAck = true;
          let r10 = t10 + 100, n10 = e10.slice(t10, r10);
          this.ajax("POST", { "Content-Type": "application/x-ndjson" }, n10.join("\n"), () => this.onerror("timeout"), (t11) => {
            t11 && 200 === t11.status ? r10 < e10.length ? this.batchSend(e10, r10) : this.batchBuffer.length > 0 ? (this.batchSend(this.batchBuffer), this.batchBuffer = []) : this.awaitingBatchAck = false : (this.awaitingBatchAck = false, this.onerror(t11 && t11.status), this.closeAndRetry(1011, "internal server error", false));
          });
        }
        close(e10, t10, r10) {
          for (let e11 of this.reqs) e11.abort();
          this.readyState = 3;
          let n10 = Object.assign({ code: 1e3, reason: void 0, wasClean: true }, { code: e10, reason: t10, wasClean: r10 });
          this.batchBuffer = [], clearTimeout(this.currentBatchTimer), this.currentBatchTimer = null, "u" > typeof CloseEvent ? this.onclose(new CloseEvent("close", n10)) : this.onclose(n10);
        }
        ajax(e10, t10, r10, n10, s10) {
          let i10, a2 = () => {
            this.reqs.delete(i10), n10();
          };
          i10 = n$.request(e10, this.endpointURL(), t10, r10, this.timeout, a2, (e11) => {
            this.reqs.delete(i10), this.isActive() && s10(e11);
          }), this.reqs.add(i10);
        }
      }, nD = class e10 {
        constructor(t10, r10 = {}) {
          let n10 = r10.events || { state: "presence_state", diff: "presence_diff" };
          this.state = /* @__PURE__ */ Object.create(null), this.pendingDiffs = [], this.channel = t10, this.joinRef = null, this.caller = { onJoin: function() {
          }, onLeave: function() {
          }, onSync: function() {
          } }, this.channel.on(n10.state, (t11) => {
            let { onJoin: r11, onLeave: n11, onSync: s10 } = this.caller;
            this.joinRef = this.channel.joinRef(), this.state = e10.syncState(this.state, t11, r11, n11), this.pendingDiffs.forEach((t12) => {
              this.state = e10.syncDiff(this.state, t12, r11, n11);
            }), this.pendingDiffs = [], s10();
          }), this.channel.on(n10.diff, (t11) => {
            let { onJoin: r11, onLeave: n11, onSync: s10 } = this.caller;
            this.inPendingSyncState() ? this.pendingDiffs.push(t11) : (this.state = e10.syncDiff(this.state, t11, r11, n11), s10());
          });
        }
        onJoin(e11) {
          this.caller.onJoin = e11;
        }
        onLeave(e11) {
          this.caller.onLeave = e11;
        }
        onSync(e11) {
          this.caller.onSync = e11;
        }
        list(t10) {
          return e10.list(this.state, t10);
        }
        inPendingSyncState() {
          return !this.joinRef || this.joinRef !== this.channel.joinRef();
        }
        static syncState(e11, t10, r10, n10) {
          let s10 = this.toNullProtoObj(this.clone(e11));
          t10 = this.toNullProtoObj(t10);
          let i10 = /* @__PURE__ */ Object.create(null), a2 = /* @__PURE__ */ Object.create(null);
          return this.map(s10, (e12, r11) => {
            t10[e12] || (a2[e12] = r11);
          }), this.map(t10, (e12, t11) => {
            let r11 = s10[e12];
            if (r11) {
              let n11 = t11.metas.map((e13) => e13.phx_ref), s11 = r11.metas.map((e13) => e13.phx_ref), o2 = t11.metas.filter((e13) => 0 > s11.indexOf(e13.phx_ref)), l2 = r11.metas.filter((e13) => 0 > n11.indexOf(e13.phx_ref));
              o2.length > 0 && (i10[e12] = t11, i10[e12].metas = o2), l2.length > 0 && (a2[e12] = this.clone(r11), a2[e12].metas = l2);
            } else i10[e12] = t11;
          }), this.syncDiff(s10, { joins: i10, leaves: a2 }, r10, n10);
        }
        static syncDiff(e11, t10, r10, n10) {
          e11 = this.toNullProtoObj(e11);
          let { joins: s10, leaves: i10 } = this.clone(t10);
          return r10 || (r10 = function() {
          }), n10 || (n10 = function() {
          }), this.map(s10, (t11, n11) => {
            let s11 = e11[t11];
            if (e11[t11] = this.clone(n11), s11) {
              let r11 = e11[t11].metas.map((e12) => e12.phx_ref), n12 = s11.metas.filter((e12) => 0 > r11.indexOf(e12.phx_ref));
              e11[t11].metas.unshift(...n12);
            }
            r10(t11, s11, n11);
          }), this.map(i10, (t11, r11) => {
            let s11 = e11[t11];
            if (!s11) return;
            let i11 = r11.metas.map((e12) => e12.phx_ref);
            s11.metas = s11.metas.filter((e12) => 0 > i11.indexOf(e12.phx_ref)), n10(t11, s11, r11), 0 === s11.metas.length && delete e11[t11];
          }), e11;
        }
        static list(e11, t10) {
          return t10 || (t10 = function(e12, t11) {
            return t11;
          }), this.map(e11, (e12, r10) => t10(e12, r10));
        }
        static map(e11, t10) {
          return Object.getOwnPropertyNames(e11).map((r10) => t10(r10, e11[r10]));
        }
        static toNullProtoObj(e11) {
          if (null === Object.getPrototypeOf(e11)) return e11;
          let t10 = /* @__PURE__ */ Object.create(null);
          return Object.getOwnPropertyNames(e11).forEach((r10) => {
            t10[r10] = e11[r10];
          }), t10;
        }
        static clone(e11) {
          return JSON.parse(JSON.stringify(e11));
        }
      }, nU = { HEADER_LENGTH: 1, META_LENGTH: 4, KINDS: { push: 0, reply: 1, broadcast: 2 }, encode(e10, t10) {
        return e10.payload.constructor === ArrayBuffer ? t10(this.binaryEncode(e10)) : t10(JSON.stringify([e10.join_ref, e10.ref, e10.topic, e10.event, e10.payload]));
      }, decode(e10, t10) {
        if (e10.constructor === ArrayBuffer) return t10(this.binaryDecode(e10));
        {
          let [r10, n10, s10, i10, a2] = JSON.parse(e10);
          return t10({ join_ref: r10, ref: n10, topic: s10, event: i10, payload: a2 });
        }
      }, binaryEncode(e10) {
        let { join_ref: t10, ref: r10, event: n10, topic: s10, payload: i10 } = e10, a2 = new TextEncoder(), o2 = a2.encode(t10), l2 = a2.encode(r10), c2 = a2.encode(s10), u2 = a2.encode(n10);
        this.assertFieldSize(o2.byteLength, "join_ref"), this.assertFieldSize(l2.byteLength, "ref"), this.assertFieldSize(c2.byteLength, "topic"), this.assertFieldSize(u2.byteLength, "event");
        let h2 = this.META_LENGTH + o2.byteLength + l2.byteLength + c2.byteLength + u2.byteLength, d2 = new ArrayBuffer(this.HEADER_LENGTH + h2), p2 = new Uint8Array(d2), f2 = new DataView(d2), g2 = 0;
        f2.setUint8(g2++, this.KINDS.push), f2.setUint8(g2++, o2.byteLength), f2.setUint8(g2++, l2.byteLength), f2.setUint8(g2++, c2.byteLength), f2.setUint8(g2++, u2.byteLength), p2.set(o2, g2), g2 += o2.byteLength, p2.set(l2, g2), g2 += l2.byteLength, p2.set(c2, g2), g2 += c2.byteLength, p2.set(u2, g2), g2 += u2.byteLength;
        var m2 = new Uint8Array(d2.byteLength + i10.byteLength);
        return m2.set(p2, 0), m2.set(new Uint8Array(i10), d2.byteLength), m2.buffer;
      }, assertFieldSize(e10, t10) {
        if (e10 > 255) throw Error(`unable to convert ${t10} to binary: must be less than or equal to 255 bytes, but is ${e10} bytes`);
      }, binaryDecode(e10) {
        let t10 = new DataView(e10), r10 = t10.getUint8(0), n10 = new TextDecoder();
        switch (r10) {
          case this.KINDS.push:
            return this.decodePush(e10, t10, n10);
          case this.KINDS.reply:
            return this.decodeReply(e10, t10, n10);
          case this.KINDS.broadcast:
            return this.decodeBroadcast(e10, t10, n10);
        }
      }, decodePush(e10, t10, r10) {
        let n10 = t10.getUint8(1), s10 = t10.getUint8(2), i10 = t10.getUint8(3), a2 = this.HEADER_LENGTH + this.META_LENGTH - 1, o2 = r10.decode(e10.slice(a2, a2 + n10));
        a2 += n10;
        let l2 = r10.decode(e10.slice(a2, a2 + s10));
        a2 += s10;
        let c2 = r10.decode(e10.slice(a2, a2 + i10));
        return a2 += i10, { join_ref: o2, ref: null, topic: l2, event: c2, payload: e10.slice(a2, e10.byteLength) };
      }, decodeReply(e10, t10, r10) {
        let n10 = t10.getUint8(1), s10 = t10.getUint8(2), i10 = t10.getUint8(3), a2 = t10.getUint8(4), o2 = this.HEADER_LENGTH + this.META_LENGTH, l2 = r10.decode(e10.slice(o2, o2 + n10));
        o2 += n10;
        let c2 = r10.decode(e10.slice(o2, o2 + s10));
        o2 += s10;
        let u2 = r10.decode(e10.slice(o2, o2 + i10));
        o2 += i10;
        let h2 = r10.decode(e10.slice(o2, o2 + a2));
        return o2 += a2, { join_ref: l2, ref: c2, topic: u2, event: nx, payload: { status: h2, response: e10.slice(o2, e10.byteLength) } };
      }, decodeBroadcast(e10, t10, r10) {
        let n10 = t10.getUint8(1), s10 = t10.getUint8(2), i10 = this.HEADER_LENGTH + 2, a2 = r10.decode(e10.slice(i10, i10 + n10));
        i10 += n10;
        let o2 = r10.decode(e10.slice(i10, i10 + s10));
        return i10 += s10, { join_ref: null, ref: null, topic: a2, event: o2, payload: e10.slice(i10, e10.byteLength) };
      } }, nM = class {
        constructor(e10, t10 = {}) {
          this.stateChangeCallbacks = { open: [], close: [], error: [], message: [] }, this.channels = [], this.sendBuffer = [], this.ref = 0, this.fallbackRef = null, this.timeout = t10.timeout || 1e4, this.transport = t10.transport || nw.WebSocket || nL, this.conn = void 0, this.primaryPassedHealthCheck = false, this.longPollFallbackMs = t10.longPollFallbackMs, this.fallbackTimer = null;
          let r10 = null;
          try {
            r10 = nw && nw.sessionStorage;
          } catch {
          }
          this.sessionStore = t10.sessionStorage || r10, this.establishedConnections = 0, this.defaultEncoder = nU.encode.bind(nU), this.defaultDecoder = nU.decode.bind(nU), this.closeWasClean = true, this.disconnecting = false, this.binaryType = t10.binaryType || "arraybuffer", this.connectClock = 1, this.pageHidden = false, this.encode = void 0, this.decode = void 0, this.transport !== nL ? (this.encode = t10.encode || this.defaultEncoder, this.decode = t10.decode || this.defaultDecoder) : (this.encode = this.defaultEncoder, this.decode = this.defaultDecoder), this.heartbeatIntervalMs = t10.heartbeatIntervalMs || 3e4, this.autoSendHeartbeat = t10.autoSendHeartbeat ?? true, this.heartbeatCallback = t10.heartbeatCallback ?? (() => {
          }), this.rejoinAfterMs = (e11) => t10.rejoinAfterMs ? t10.rejoinAfterMs(e11) : [1e3, 2e3, 5e3][e11 - 1] || 1e4, this.reconnectAfterMs = (e11) => t10.reconnectAfterMs ? t10.reconnectAfterMs(e11) : [10, 50, 100, 150, 200, 250, 500, 1e3, 2e3][e11 - 1] || 5e3, this.logger = t10.logger || null, !this.logger && t10.debug && (this.logger = (e11, t11, r11) => {
            console.log(`${e11}: ${t11}`, r11);
          }), this.longpollerTimeout = t10.longpollerTimeout || 2e4, this.params = nv(t10.params || {}), this.endPoint = `${e10}/${nO}`, this.vsn = t10.vsn || "2.0.0", this.heartbeatTimeoutTimer = null, this.heartbeatTimer = null, this.heartbeatSentAt = null, this.pendingHeartbeatRef = null, this.reconnectTimer = new nN(() => {
            if (this.pageHidden) {
              this.log("Not reconnecting as page is hidden!"), this.teardown();
              return;
            }
            this.teardown(async () => {
              t10.beforeReconnect && await t10.beforeReconnect(), this.connect();
            });
          }, this.reconnectAfterMs), this.authToken = t10.authToken && nv(t10.authToken);
        }
        getLongPollTransport() {
          return nL;
        }
        replaceTransport(e10) {
          this.connectClock++, this.closeWasClean = true, clearTimeout(this.fallbackTimer), this.reconnectTimer.reset(), this.conn && (this.conn.close(), this.conn = null), this.transport = e10;
        }
        protocol() {
          return location.protocol.match(/^https/) ? "wss" : "ws";
        }
        endPointURL() {
          let e10 = n$.appendParams(n$.appendParams(this.endPoint, this.params()), { vsn: this.vsn });
          return "/" !== e10.charAt(0) ? e10 : "/" === e10.charAt(1) ? `${this.protocol()}:${e10}` : `${this.protocol()}://${location.host}${e10}`;
        }
        disconnect(e10, t10, r10) {
          this.connectClock++, this.disconnecting = true, this.closeWasClean = true, clearTimeout(this.fallbackTimer), this.reconnectTimer.reset(), this.teardown(() => {
            this.disconnecting = false, e10 && e10();
          }, t10, r10);
        }
        connect(e10) {
          e10 && (console && console.log("passing params to connect is deprecated. Instead pass :params to the Socket constructor"), this.params = nv(e10)), (!this.conn || this.disconnecting) && (this.longPollFallbackMs && this.transport !== nL ? this.connectWithFallback(nL, this.longPollFallbackMs) : this.transportConnect());
        }
        log(e10, t10, r10) {
          this.logger && this.logger(e10, t10, r10);
        }
        hasLogger() {
          return null !== this.logger;
        }
        onOpen(e10) {
          let t10 = this.makeRef();
          return this.stateChangeCallbacks.open.push([t10, e10]), t10;
        }
        onClose(e10) {
          let t10 = this.makeRef();
          return this.stateChangeCallbacks.close.push([t10, e10]), t10;
        }
        onError(e10) {
          let t10 = this.makeRef();
          return this.stateChangeCallbacks.error.push([t10, e10]), t10;
        }
        onMessage(e10) {
          let t10 = this.makeRef();
          return this.stateChangeCallbacks.message.push([t10, e10]), t10;
        }
        onHeartbeat(e10) {
          this.heartbeatCallback = e10;
        }
        ping(e10) {
          if (!this.isConnected()) return false;
          let t10 = this.makeRef(), r10 = Date.now();
          this.push({ topic: "phoenix", event: "heartbeat", payload: {}, ref: t10 });
          let n10 = this.onMessage((s10) => {
            s10.ref === t10 && (this.off([n10]), e10(Date.now() - r10));
          });
          return true;
        }
        transportName(e10) {
          return e10 === nL ? "LongPoll" : e10.name;
        }
        transportConnect() {
          let e10;
          this.connectClock++, this.closeWasClean = false, this.authToken && (e10 = ["phoenix", `${nC}${btoa(this.authToken()).replace(/=/g, "")}`]), this.conn = new this.transport(this.endPointURL(), e10), this.conn.binaryType = this.binaryType, this.conn.timeout = this.longpollerTimeout, this.conn.onopen = () => this.onConnOpen(), this.conn.onerror = (e11) => this.onConnError(e11), this.conn.onmessage = (e11) => this.onConnMessage(e11), this.conn.onclose = (e11) => this.onConnClose(e11);
        }
        getSession(e10) {
          return this.sessionStore && this.sessionStore.getItem(e10);
        }
        storeSession(e10, t10) {
          this.sessionStore && this.sessionStore.setItem(e10, t10);
        }
        connectWithFallback(e10, t10 = 2500) {
          let r10, n10;
          clearTimeout(this.fallbackTimer);
          let s10 = false, i10 = true, a2 = this.transportName(e10), o2 = (t11) => {
            this.log("transport", `falling back to ${a2}...`, t11), this.off([r10, n10]), i10 = false, this.replaceTransport(e10), this.transportConnect();
          };
          if (this.getSession(`phx:fallback:${a2}`)) return o2("memorized");
          this.fallbackTimer = setTimeout(o2, t10), n10 = this.onError((e11) => {
            this.log("transport", "error", e11), i10 && !s10 && (clearTimeout(this.fallbackTimer), o2(e11));
          }), this.fallbackRef && this.off([this.fallbackRef]), this.fallbackRef = this.onOpen(() => {
            if (s10 = true, !i10) {
              let t11 = this.transportName(e10);
              return this.primaryPassedHealthCheck || this.storeSession(`phx:fallback:${t11}`, "true"), this.log("transport", `established ${t11} fallback`);
            }
            clearTimeout(this.fallbackTimer), this.fallbackTimer = setTimeout(o2, t10), this.ping((e11) => {
              this.log("transport", "connected to primary after", e11), this.primaryPassedHealthCheck = true, clearTimeout(this.fallbackTimer);
            });
          }), this.transportConnect();
        }
        clearHeartbeats() {
          clearTimeout(this.heartbeatTimer), clearTimeout(this.heartbeatTimeoutTimer);
        }
        onConnOpen() {
          this.hasLogger() && this.log("transport", `connected to ${this.endPointURL()}`), this.closeWasClean = false, this.disconnecting = false, this.establishedConnections++, this.flushSendBuffer(), this.reconnectTimer.reset(), this.autoSendHeartbeat && this.resetHeartbeat(), this.triggerStateCallbacks("open");
        }
        heartbeatTimeout() {
          if (this.pendingHeartbeatRef) {
            this.pendingHeartbeatRef = null, this.heartbeatSentAt = null, this.hasLogger() && this.log("transport", "heartbeat timeout. Attempting to re-establish connection");
            try {
              this.heartbeatCallback("timeout");
            } catch (e10) {
              this.log("error", "error in heartbeat callback", e10);
            }
            this.triggerChanError(Error("heartbeat timeout")), this.closeWasClean = false, this.teardown(() => this.reconnectTimer.scheduleTimeout(), 1e3, "heartbeat timeout");
          }
        }
        resetHeartbeat() {
          this.conn && this.conn.skipHeartbeat || (this.pendingHeartbeatRef = null, this.clearHeartbeats(), this.heartbeatTimer = setTimeout(() => this.sendHeartbeat(), this.heartbeatIntervalMs));
        }
        teardown(e10, t10, r10) {
          if (!this.conn) return e10 && e10();
          let n10 = this.conn;
          this.waitForBufferDone(n10, () => {
            t10 ? n10.close(t10, r10 || "") : n10.close(), this.waitForSocketClosed(n10, () => {
              this.conn === n10 && (this.conn.onopen = function() {
              }, this.conn.onerror = function() {
              }, this.conn.onmessage = function() {
              }, this.conn.onclose = function() {
              }, this.conn = null), e10 && e10();
            });
          });
        }
        waitForBufferDone(e10, t10, r10 = 1) {
          5 !== r10 && e10.bufferedAmount ? setTimeout(() => {
            this.waitForBufferDone(e10, t10, r10 + 1);
          }, 150 * r10) : t10();
        }
        waitForSocketClosed(e10, t10, r10 = 1) {
          5 === r10 || 3 === e10.readyState ? t10() : setTimeout(() => {
            this.waitForSocketClosed(e10, t10, r10 + 1);
          }, 150 * r10);
        }
        onConnClose(e10) {
          this.conn && (this.conn.onclose = () => {
          }), this.hasLogger() && this.log("transport", "close", e10), this.triggerChanError(e10), this.clearHeartbeats(), this.closeWasClean || this.reconnectTimer.scheduleTimeout(), this.triggerStateCallbacks("close", e10);
        }
        onConnError(e10) {
          this.hasLogger() && this.log("transport", "error", e10);
          let t10 = this.transport, r10 = this.establishedConnections;
          this.triggerStateCallbacks("error", e10, t10, r10), (t10 === this.transport || r10 > 0) && this.triggerChanError(e10);
        }
        triggerChanError(e10) {
          this.channels.forEach((t10) => {
            t10.isErrored() || t10.isLeaving() || t10.isClosed() || t10.trigger(nP, e10);
          });
        }
        connectionState() {
          switch (this.conn && this.conn.readyState) {
            case 0:
              return "connecting";
            case 1:
              return "open";
            case 2:
              return "closing";
            default:
              return "closed";
          }
        }
        isConnected() {
          return "open" === this.connectionState();
        }
        remove(e10) {
          this.off(e10.stateChangeRefs), this.channels = this.channels.filter((t10) => t10 !== e10);
        }
        off(e10) {
          for (let t10 in this.stateChangeCallbacks) this.stateChangeCallbacks[t10] = this.stateChangeCallbacks[t10].filter(([t11]) => -1 === e10.indexOf(t11));
        }
        channel(e10, t10 = {}) {
          let r10 = new nj(e10, t10, this);
          return this.channels.push(r10), r10;
        }
        push(e10) {
          if (this.hasLogger()) {
            let { topic: t10, event: r10, payload: n10, ref: s10, join_ref: i10 } = e10;
            this.log("push", `${t10} ${r10} (${i10}, ${s10})`, n10);
          }
          this.isConnected() ? this.encode(e10, (e11) => this.conn.send(e11)) : this.sendBuffer.push(() => this.encode(e10, (e11) => this.conn.send(e11)));
        }
        makeRef() {
          let e10 = this.ref + 1;
          return e10 === this.ref ? this.ref = 0 : this.ref = e10, this.ref.toString();
        }
        sendHeartbeat() {
          if (!this.isConnected()) {
            try {
              this.heartbeatCallback("disconnected");
            } catch (e10) {
              this.log("error", "error in heartbeat callback", e10);
            }
            return;
          }
          if (this.pendingHeartbeatRef) return void this.heartbeatTimeout();
          this.pendingHeartbeatRef = this.makeRef(), this.heartbeatSentAt = Date.now(), this.push({ topic: "phoenix", event: "heartbeat", payload: {}, ref: this.pendingHeartbeatRef });
          try {
            this.heartbeatCallback("sent");
          } catch (e10) {
            this.log("error", "error in heartbeat callback", e10);
          }
          this.heartbeatTimeoutTimer = setTimeout(() => this.heartbeatTimeout(), this.heartbeatIntervalMs);
        }
        flushSendBuffer() {
          this.isConnected() && this.sendBuffer.length > 0 && (this.sendBuffer.forEach((e10) => e10()), this.sendBuffer = []);
        }
        onConnMessage(e10) {
          this.decode(e10.data, (e11) => {
            let { topic: t10, event: r10, payload: n10, ref: s10, join_ref: i10 } = e11;
            if (s10 && s10 === this.pendingHeartbeatRef) {
              let e12 = this.heartbeatSentAt ? Date.now() - this.heartbeatSentAt : void 0;
              this.clearHeartbeats();
              try {
                this.heartbeatCallback("ok" === n10.status ? "ok" : "error", e12);
              } catch (e13) {
                this.log("error", "error in heartbeat callback", e13);
              }
              this.pendingHeartbeatRef = null, this.heartbeatSentAt = null, this.autoSendHeartbeat && (this.heartbeatTimer = setTimeout(() => this.sendHeartbeat(), this.heartbeatIntervalMs));
            }
            this.hasLogger() && this.log("receive", `${n10.status || ""} ${t10} ${r10} ${s10 && "(" + s10 + ")" || ""}`.trim(), n10);
            for (let e12 = 0; e12 < this.channels.length; e12++) {
              let a2 = this.channels[e12];
              a2.isMember(t10, r10, n10, i10) && a2.trigger(r10, n10, s10, i10);
            }
            this.triggerStateCallbacks("message", e11);
          });
        }
        triggerStateCallbacks(e10, ...t10) {
          try {
            this.stateChangeCallbacks[e10].forEach(([r10, n10]) => {
              try {
                n10(...t10);
              } catch (t11) {
                this.log("error", `error in ${e10} callback`, t11);
              }
            });
          } catch (t11) {
            this.log("error", `error triggering ${e10} callbacks`, t11);
          }
        }
        leaveOpenTopic(e10) {
          let t10 = this.channels.find((t11) => t11.topic === e10 && (t11.isJoined() || t11.isJoining()));
          t10 && (this.hasLogger() && this.log("transport", `leaving duplicate topic "${e10}"`), t10.leave());
        }
      };
      class nq {
        constructor(e10, t10) {
          var r10;
          let n10 = (null == (r10 = t10) ? void 0 : r10.events) && { events: r10.events };
          this.presence = new nD(e10.getChannel(), n10), this.presence.onJoin((t11, r11, n11) => {
            let s10 = nq.onJoinPayload(t11, r11, n11);
            e10.getChannel().trigger("presence", s10);
          }), this.presence.onLeave((t11, r11, n11) => {
            let s10 = nq.onLeavePayload(t11, r11, n11);
            e10.getChannel().trigger("presence", s10);
          }), this.presence.onSync(() => {
            e10.getChannel().trigger("presence", { event: "sync" });
          });
        }
        get state() {
          return nq.transformState(this.presence.state);
        }
        static transformState(e10) {
          return Object.getOwnPropertyNames(e10 = JSON.parse(JSON.stringify(e10))).reduce((t10, r10) => {
            let n10 = e10[r10];
            return t10[r10] = nB(n10), t10;
          }, {});
        }
        static onJoinPayload(e10, t10, r10) {
          return { event: "join", key: e10, currentPresences: nF(t10), newPresences: nB(r10) };
        }
        static onLeavePayload(e10, t10, r10) {
          return { event: "leave", key: e10, currentPresences: nF(t10), leftPresences: nB(r10) };
        }
      }
      function nB(e10) {
        return e10.metas.map((e11) => {
          let t10 = Object.defineProperties({}, Object.getOwnPropertyDescriptors(e11));
          return t10.presence_ref = t10.phx_ref, delete t10.phx_ref, delete t10.phx_ref_prev, t10;
        });
      }
      function nF(e10) {
        return (null == e10 ? void 0 : e10.metas) ? nB(e10) : [];
      }
      (ed = ev || (ev = {})).SYNC = "sync", ed.JOIN = "join", ed.LEAVE = "leave";
      class nH {
        get state() {
          return this.presenceAdapter.state;
        }
        constructor(e10, t10) {
          this.channel = e10, this.presenceAdapter = new nq(this.channel.channelAdapter, t10);
        }
      }
      class nG {
        constructor(e10, t10, r10) {
          let n10 = { config: Object.assign({ broadcast: { ack: false, self: false }, presence: { key: "", enabled: false }, private: false }, r10.config) };
          this.channel = e10.getSocket().channel(t10, n10), this.socket = e10;
        }
        get state() {
          return this.channel.state;
        }
        set state(e10) {
          this.channel.state = e10;
        }
        get joinedOnce() {
          return this.channel.joinedOnce;
        }
        get joinPush() {
          return this.channel.joinPush;
        }
        get rejoinTimer() {
          return this.channel.rejoinTimer;
        }
        on(e10, t10) {
          return this.channel.on(e10, t10);
        }
        off(e10, t10) {
          this.channel.off(e10, t10);
        }
        subscribe(e10) {
          return this.channel.join(e10);
        }
        unsubscribe(e10) {
          return this.channel.leave(e10);
        }
        teardown() {
          this.channel.teardown();
        }
        onClose(e10) {
          this.channel.onClose(e10);
        }
        onError(e10) {
          return this.channel.onError(e10);
        }
        push(e10, t10, r10) {
          let n10;
          try {
            n10 = this.channel.push(e10, t10, r10);
          } catch (t11) {
            throw Error(`tried to push '${e10}' to '${this.channel.topic}' before joining. Use channel.subscribe() before pushing events`);
          }
          if (this.channel.pushBuffer.length > 100) {
            let e11 = this.channel.pushBuffer.shift();
            e11.cancelTimeout(), this.socket.log("channel", `discarded push due to buffer overflow: ${e11.event}`, e11.payload());
          }
          return n10;
        }
        updateJoinPayload(e10) {
          let t10 = this.channel.joinPush.payload();
          this.channel.joinPush.payload = () => Object.assign(Object.assign({}, t10), e10);
        }
        canPush() {
          return this.socket.isConnected() && this.state === na;
        }
        isJoined() {
          return this.state === na;
        }
        isJoining() {
          return "joining" === this.state;
        }
        isClosed() {
          return "closed" === this.state;
        }
        isLeaving() {
          return "leaving" === this.state;
        }
        updateFilterBindings(e10) {
          this.channel.filterBindings = e10;
        }
        updatePayloadTransform(e10) {
          this.channel.onMessage = e10;
        }
        getChannel() {
          return this.channel;
        }
      }
      let nW = /[,()"\\]/, nV = (e10) => {
        let t10 = null === e10 ? "null" : String(e10);
        return nW.test(t10) || t10 !== t10.trim() ? `"${t10.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"` : t10;
      };
      class nz {
        constructor() {
          this.filters = [];
        }
        add(e10, t10, r10, n10 = false) {
          return this.filters.push(`${e10}=${n10 ? "not." : ""}${((e11, t11) => {
            if ("in" === e11) {
              let e12 = Array.isArray(t11) ? t11 : [t11];
              if (0 === e12.length) throw Error("Realtime `in` filter requires at least one value.");
              let r11 = Array.from(new Set(e12)).map((e13) => nV(e13)).join(",");
              return `in.(${r11})`;
            }
            if ("is" === e11) return `is.${null === t11 ? "null" : String(t11)}`;
            return `${e11}.${nV(t11)}`;
          })(t10, r10)}`), this;
        }
        eq(e10, t10) {
          return this.add(e10, "eq", t10);
        }
        neq(e10, t10) {
          return this.add(e10, "neq", t10);
        }
        gt(e10, t10) {
          return this.add(e10, "gt", t10);
        }
        gte(e10, t10) {
          return this.add(e10, "gte", t10);
        }
        lt(e10, t10) {
          return this.add(e10, "lt", t10);
        }
        lte(e10, t10) {
          return this.add(e10, "lte", t10);
        }
        in(e10, t10) {
          return this.add(e10, "in", t10);
        }
        like(e10, t10) {
          return this.add(e10, "like", t10);
        }
        ilike(e10, t10) {
          return this.add(e10, "ilike", t10);
        }
        match(e10, t10) {
          return this.add(e10, "match", t10);
        }
        imatch(e10, t10) {
          return this.add(e10, "imatch", t10);
        }
        is(e10, t10) {
          return this.add(e10, "is", t10);
        }
        isDistinct(e10, t10) {
          return this.add(e10, "isdistinct", t10);
        }
        not(e10, t10, r10) {
          return this.add(e10, t10, r10, true);
        }
        build() {
          return this.filters.join(",");
        }
        toString() {
          return this.build();
        }
      }
      (ep = ew || (ew = {})).ALL = "*", ep.INSERT = "INSERT", ep.UPDATE = "UPDATE", ep.DELETE = "DELETE", (ef = e_ || (e_ = {})).BROADCAST = "broadcast", ef.PRESENCE = "presence", ef.POSTGRES_CHANGES = "postgres_changes", ef.SYSTEM = "system", (eg = eS || (eS = {})).SUBSCRIBED = "SUBSCRIBED", eg.TIMED_OUT = "TIMED_OUT", eg.CLOSED = "CLOSED", eg.CHANNEL_ERROR = "CHANNEL_ERROR";
      class nK {
        get state() {
          return this.channelAdapter.state;
        }
        set state(e10) {
          this.channelAdapter.state = e10;
        }
        get joinedOnce() {
          return this.channelAdapter.joinedOnce;
        }
        get timeout() {
          return this.socket.timeout;
        }
        get joinPush() {
          return this.channelAdapter.joinPush;
        }
        get rejoinTimer() {
          return this.channelAdapter.rejoinTimer;
        }
        constructor(e10, t10 = { config: {} }, r10) {
          var n10, s10;
          if (this.topic = e10, this.params = t10, this.socket = r10, this.bindings = {}, this.subTopic = e10.replace(/^realtime:/i, ""), this.params.config = Object.assign({ broadcast: { ack: false, self: false }, presence: { key: "", enabled: false }, private: false }, t10.config), this.channelAdapter = new nG(this.socket.socketAdapter, e10, this.params), this.presence = new nH(this), this._onClose(() => {
            this.socket._remove(this);
          }), this._updateFilterTransform(), this.broadcastEndpointURL = nb(this.socket.socketAdapter.endPointURL()), this.private = this.params.config.private || false, !this.private && (null == (s10 = null == (n10 = this.params.config) ? void 0 : n10.broadcast) ? void 0 : s10.replay)) throw Error(`tried to use replay on public channel '${this.topic}'. It must be a private channel.`);
        }
        subscribe(e10, t10 = this.timeout) {
          var r10, n10, s10, i10;
          if (this.socket.isConnected() || this.socket.connect(), this.channelAdapter.isClosed()) {
            let { config: { broadcast: a2, presence: o2, private: l2, postgres_changes_options: c2 } } = this.params, u2 = null != (n10 = null == (r10 = this.bindings.postgres_changes) ? void 0 : r10.map((e11) => e11.filter)) ? n10 : [], h2 = !!this.bindings[e_.PRESENCE] && this.bindings[e_.PRESENCE].length > 0 || (null == (s10 = this.params.config.presence) ? void 0 : s10.enabled) === true, d2 = {}, p2 = Object.assign({ broadcast: a2, presence: Object.assign(Object.assign({}, o2), { enabled: h2 }), postgres_changes: u2, private: l2 }, c2 ? { postgres_changes_options: c2 } : {});
            this.socket.accessTokenValue && (d2.access_token = this.socket.accessTokenValue), this._onError((t11) => {
              null == e10 || e10(eS.CHANNEL_ERROR, (function(e11) {
                if (e11 instanceof Error) return e11;
                if ("string" == typeof e11) return Error(e11);
                if (e11 && "object" == typeof e11) {
                  if ("number" == typeof e11.code) {
                    let t12 = "string" == typeof e11.reason && e11.reason ? ` (${e11.reason})` : "";
                    return Error(`socket closed: ${e11.code}${t12}`, { cause: e11 });
                  }
                  return Error("channel error: transport failure", { cause: e11 });
                }
                return Error("channel error: connection lost");
              })(t11));
            }), this._onClose(() => null == e10 ? void 0 : e10(eS.CLOSED)), this.updateJoinPayload(Object.assign({ config: p2 }, d2)), this._updateFilterMessage();
            let f2 = (null == c2 ? void 0 : c2.wait) && u2.length > 0 ? Math.max(t10, (null != (i10 = c2.timeout) ? i10 : 15e3) + 1e4) : t10;
            this.channelAdapter.subscribe(f2).receive("ok", async ({ postgres_changes: t11 }) => {
              if (this.socket._isManualToken() || this.socket.setAuth(), void 0 === t11) {
                null == e10 || e10(eS.SUBSCRIBED);
                return;
              }
              this._updatePostgresBindings(t11, e10);
            }).receive("error", (t11) => {
              this.state = ni;
              let r11 = Object.values(t11).join(", ") || "error";
              null == e10 || e10(eS.CHANNEL_ERROR, Error(r11, { cause: t11 }));
            }).receive("timeout", () => {
              null == e10 || e10(eS.TIMED_OUT);
            });
          }
          return this;
        }
        _updatePostgresBindings(e10, t10) {
          var r10;
          let n10 = this.bindings.postgres_changes, s10 = null != (r10 = null == n10 ? void 0 : n10.length) ? r10 : 0, i10 = [];
          for (let r11 = 0; r11 < s10; r11++) {
            let s11 = n10[r11], { filter: { event: a2, schema: o2, table: l2, filter: c2 } } = s11, u2 = e10 && e10[r11];
            if (u2 && u2.event === a2 && nK.isFilterValueEqual(u2.schema, o2) && nK.isFilterValueEqual(u2.table, l2) && nK.isFilterValueEqual(u2.filter, c2)) i10.push(Object.assign(Object.assign({}, s11), { id: u2.id }));
            else {
              this.unsubscribe(), this.state = ni, null == t10 || t10(eS.CHANNEL_ERROR, Error("mismatch between server and client bindings for postgres changes"));
              return;
            }
          }
          this.bindings.postgres_changes = i10, this.state != ni && t10 && t10(eS.SUBSCRIBED);
        }
        presenceState() {
          return this.presence.state;
        }
        async track(e10, t10 = {}) {
          return await this.send({ type: "presence", event: "track", payload: e10 }, t10);
        }
        async untrack(e10 = {}) {
          return await this.send({ type: "presence", event: "untrack" }, e10);
        }
        on(e10, t10, r10) {
          let n10 = this.channelAdapter.isJoined() || this.channelAdapter.isJoining(), s10 = e10 === e_.PRESENCE || e10 === e_.POSTGRES_CHANGES;
          if (n10 && s10) throw this.socket.log("channel", `cannot add \`${e10}\` callbacks for ${this.topic} after \`subscribe()\`.`), Error(`cannot add \`${e10}\` callbacks for ${this.topic} after \`subscribe()\`.`);
          return this._on(e10, t10, r10);
        }
        async httpSend(e10, t10, r10 = {}) {
          var n10;
          if (null == t10) return Promise.reject(Error("Payload is required for httpSend()"));
          let s10 = t10 instanceof ArrayBuffer || ArrayBuffer.isView(t10), i10 = { apikey: this.socket.apiKey ? this.socket.apiKey : "", "Content-Type": s10 ? "application/octet-stream" : "application/json" };
          this.socket.accessTokenValue && (i10.Authorization = `Bearer ${this.socket.accessTokenValue}`);
          let a2 = new URL(this.broadcastEndpointURL);
          if (a2.pathname += `/${encodeURIComponent(this.subTopic)}/events/${encodeURIComponent(e10)}`, this.private && a2.searchParams.set("private", "true"), r10.persist) {
            if (!this.private) return Promise.reject(Error("Realtime httpSend() cannot store a message on a public channel."));
            let e11 = "object" == typeof r10.persist ? r10.persist.ttl : void 0;
            void 0 === e11 ? a2.searchParams.set("persist", "true") : a2.searchParams.set("persist[ttl]", String(e11));
          }
          let o2 = { method: "POST", headers: i10, body: s10 ? t10 : JSON.stringify(t10) }, l2 = await this._fetchWithTimeout(a2.toString(), o2, null != (n10 = r10.timeout) ? n10 : this.timeout);
          if (202 === l2.status) return { success: true };
          if (404 === l2.status) return Promise.reject(Error("httpSend() requires Realtime server v2.97.0 or newer; the endpoint returned 404. Update your Supabase CLI to a recent version, or upgrade the Realtime server in your self-hosted setup. See https://github.com/supabase/supabase-js/blob/master/packages/core/realtime-js/migrations/httpsend-server-version.md"));
          let c2 = l2.statusText;
          try {
            let e11 = await l2.json();
            c2 = e11.error || e11.message || c2;
          } catch (e11) {
          }
          return Promise.reject(Error(c2));
        }
        async send(e10, t10 = {}) {
          var r10, n10;
          if ("broadcast" === e10.type && e10.persist && (!this.private || this.socket.vsn === nn)) {
            let e11 = this.private ? "Realtime send() cannot store a message with protocol 1.0.0. Use httpSend() or connect with vsn 2.0.0." : "Realtime send() cannot store a message on a public channel.";
            return this.socket.hasLogger() ? this.socket.log("channel", e11) : console.error(e11), "error";
          }
          if (this.channelAdapter.canPush() || "broadcast" !== e10.type) return new Promise((r11) => {
            var n11, s10, i10;
            let a2 = this.channelAdapter.push(e10.type, e10, t10.timeout || this.timeout);
            "broadcast" !== e10.type || (null == (i10 = null == (s10 = null == (n11 = this.params) ? void 0 : n11.config) ? void 0 : s10.broadcast) ? void 0 : i10.ack) || r11("ok"), a2.receive("ok", () => r11("ok")), a2.receive("error", (t11) => r11(e10.persist && "string" == typeof (null == t11 ? void 0 : t11.error) ? t11.error : "error")), a2.receive("timeout", () => r11("timed out"));
          });
          {
            let s10 = "Realtime send() is automatically falling back to REST API. This behavior will be deprecated in the future. Please use httpSend() explicitly for REST delivery.";
            this.socket.hasLogger() ? this.socket.log("channel", s10) : console.warn(s10);
            let { event: i10, payload: a2 } = e10;
            if (e10.persist) {
              let e11 = "Realtime send() fell back to REST and cannot store this message. The batch endpoint does not support persistence. Use httpSend() or send after the channel is connected and subscribed.";
              return this.socket.hasLogger() ? this.socket.log("channel", e11) : console.error(e11), "error";
            }
            let o2 = { apikey: this.socket.apiKey ? this.socket.apiKey : "", "Content-Type": "application/json" };
            this.socket.accessTokenValue && (o2.Authorization = `Bearer ${this.socket.accessTokenValue}`);
            let l2 = { method: "POST", headers: o2, body: JSON.stringify({ messages: [{ topic: this.subTopic, event: i10, payload: a2, private: this.private }] }) };
            try {
              let e11 = await this._fetchWithTimeout(this.broadcastEndpointURL, l2, null != (r10 = t10.timeout) ? r10 : this.timeout);
              return await (null == (n10 = e11.body) ? void 0 : n10.cancel()), e11.ok ? "ok" : "error";
            } catch (e11) {
              if (e11 instanceof Error && "AbortError" === e11.name) return "timed out";
              return "error";
            }
          }
        }
        updateJoinPayload(e10) {
          this.channelAdapter.updateJoinPayload(e10);
        }
        async unsubscribe(e10 = this.timeout) {
          return new Promise((t10) => {
            this.channelAdapter.unsubscribe(e10).receive("ok", () => t10("ok")).receive("timeout", () => t10("timed out")).receive("error", () => t10("error"));
          });
        }
        teardown() {
          this.channelAdapter.teardown();
        }
        async _fetchWithTimeout(e10, t10, r10) {
          let n10 = new AbortController(), s10 = setTimeout(() => n10.abort(), r10), i10 = await this.socket.fetch(e10, Object.assign(Object.assign({}, t10), { signal: n10.signal }));
          return clearTimeout(s10), i10;
        }
        _on(e10, t10, r10) {
          var n10;
          let s10 = e10.toLocaleLowerCase(), i10 = null == t10 ? void 0 : t10.filter;
          if ((i10 instanceof nz || "object" == typeof i10 && null !== i10 && "function" == typeof i10.build) && (t10 = Object.assign(Object.assign({}, t10), { filter: i10.build() })), s10 === e_.POSTGRES_CHANGES && (null == (n10 = this.bindings[s10]) ? void 0 : n10.find((e11) => nK.isSamePostgresFilter(e11.filter, t10)))) return this.socket.log("error", `duplicate \`postgres_changes\` binding for ${this.topic} ignored`, t10), this;
          let a2 = this.channelAdapter.on(e10, r10), o2 = { type: s10, filter: t10, callback: r10, ref: a2 };
          return this.bindings[s10] ? this.bindings[s10].push(o2) : this.bindings[s10] = [o2], this._updateFilterMessage(), this;
        }
        _onClose(e10) {
          this.channelAdapter.onClose(e10);
        }
        _onError(e10) {
          this.channelAdapter.onError(e10);
        }
        _updateFilterMessage() {
          this.channelAdapter.updateFilterBindings((e10, t10, r10) => {
            var n10, s10, i10, a2, o2, l2, c2;
            let u2 = e10.event.toLocaleLowerCase();
            if (this._notThisChannelEvent(u2, r10)) return false;
            let h2 = null == (n10 = this.bindings[u2]) ? void 0 : n10.find((t11) => t11.ref === e10.ref);
            if (!h2) return true;
            if (!["broadcast", "presence", "postgres_changes"].includes(u2)) return h2.type.toLocaleLowerCase() === u2;
            if ("id" in h2) {
              let e11 = h2.id, r11 = null == (s10 = h2.filter) ? void 0 : s10.event;
              return e11 && (null == (i10 = t10.ids) ? void 0 : i10.includes(e11)) && ("*" === r11 || (null == r11 ? void 0 : r11.toLocaleLowerCase()) === (null == (a2 = t10.data) ? void 0 : a2.type.toLocaleLowerCase()));
            }
            {
              let e11 = null == (l2 = null == (o2 = null == h2 ? void 0 : h2.filter) ? void 0 : o2.event) ? void 0 : l2.toLocaleLowerCase();
              return "*" === e11 || e11 === (null == (c2 = null == t10 ? void 0 : t10.event) ? void 0 : c2.toLocaleLowerCase());
            }
          });
        }
        _notThisChannelEvent(e10, t10) {
          let { close: r10, error: n10, leave: s10, join: i10 } = no;
          return t10 && [r10, n10, s10, i10].includes(e10) && t10 !== this.joinPush.ref;
        }
        _updateFilterTransform() {
          this.channelAdapter.updatePayloadTransform((e10, t10, r10) => {
            if ("object" == typeof t10 && "ids" in t10) {
              let e11 = t10.data, { schema: r11, table: n10, commit_timestamp: s10, type: i10, errors: a2 } = e11;
              return Object.assign(Object.assign({}, { schema: r11, table: n10, commit_timestamp: s10, eventType: i10, new: {}, old: {}, errors: a2 }), this._getPayloadRecords(e11));
            }
            return t10;
          });
        }
        copyBindings(e10) {
          if (this.joinedOnce) throw Error("cannot copy bindings into joined channel");
          for (let t10 in e10.bindings) for (let r10 of e10.bindings[t10]) this._on(r10.type, r10.filter, r10.callback);
        }
        static isFilterValueEqual(e10, t10) {
          return (null != e10 ? e10 : void 0) === (null != t10 ? t10 : void 0);
        }
        static isSamePostgresFilter(e10, t10) {
          var r10, n10, s10, i10;
          let a2 = null != (n10 = null == (r10 = null == e10 ? void 0 : e10.select) ? void 0 : r10.join()) ? n10 : void 0, o2 = null != (i10 = null == (s10 = null == t10 ? void 0 : t10.select) ? void 0 : s10.join()) ? i10 : void 0;
          return (null == e10 ? void 0 : e10.event) === (null == t10 ? void 0 : t10.event) && nK.isFilterValueEqual(null == e10 ? void 0 : e10.schema, null == t10 ? void 0 : t10.schema) && nK.isFilterValueEqual(null == e10 ? void 0 : e10.table, null == t10 ? void 0 : t10.table) && nK.isFilterValueEqual(null == e10 ? void 0 : e10.filter, null == t10 ? void 0 : t10.filter) && a2 === o2;
        }
        _getPayloadRecords(e10) {
          let t10 = { new: {}, old: {} };
          return ("INSERT" === e10.type || "UPDATE" === e10.type) && (t10.new = nc(e10.columns, e10.record)), ("UPDATE" === e10.type || "DELETE" === e10.type) && (t10.old = nc(e10.columns, e10.old_record)), t10;
        }
      }
      class nJ {
        constructor(e10, t10) {
          this.socket = new nM(e10, t10);
        }
        get timeout() {
          return this.socket.timeout;
        }
        get endPoint() {
          return this.socket.endPoint;
        }
        get transport() {
          return this.socket.transport;
        }
        get heartbeatIntervalMs() {
          return this.socket.heartbeatIntervalMs;
        }
        get heartbeatCallback() {
          return this.socket.heartbeatCallback;
        }
        set heartbeatCallback(e10) {
          this.socket.heartbeatCallback = e10;
        }
        get heartbeatTimer() {
          return this.socket.heartbeatTimer;
        }
        get pendingHeartbeatRef() {
          return this.socket.pendingHeartbeatRef;
        }
        get reconnectTimer() {
          return this.socket.reconnectTimer;
        }
        get vsn() {
          return this.socket.vsn;
        }
        get encode() {
          return this.socket.encode;
        }
        get decode() {
          return this.socket.decode;
        }
        get reconnectAfterMs() {
          return this.socket.reconnectAfterMs;
        }
        get sendBuffer() {
          return this.socket.sendBuffer;
        }
        get stateChangeCallbacks() {
          return this.socket.stateChangeCallbacks;
        }
        connect() {
          this.socket.connect();
        }
        disconnect(e10, t10, r10, n10 = 1e4) {
          return new Promise((s10) => {
            setTimeout(() => s10("timeout"), n10), this.socket.disconnect(() => {
              e10(), s10("ok");
            }, t10, r10);
          });
        }
        push(e10) {
          this.socket.push(e10);
        }
        log(e10, t10, r10) {
          this.socket.log(e10, t10, r10);
        }
        hasLogger() {
          return this.socket.hasLogger();
        }
        makeRef() {
          return this.socket.makeRef();
        }
        onOpen(e10) {
          this.socket.onOpen(e10);
        }
        onClose(e10) {
          this.socket.onClose(e10);
        }
        onError(e10) {
          this.socket.onError(e10);
        }
        onMessage(e10) {
          this.socket.onMessage(e10);
        }
        isConnected() {
          return this.socket.isConnected();
        }
        isConnecting() {
          return "connecting" == this.socket.connectionState();
        }
        isDisconnecting() {
          return "closing" == this.socket.connectionState();
        }
        connectionState() {
          return this.socket.connectionState();
        }
        endPointURL() {
          return this.socket.endPointURL();
        }
        sendHeartbeat() {
          this.socket.sendHeartbeat();
        }
        getSocket() {
          return this.socket;
        }
      }
      let nX = [1e3, 2e3, 5e3, 1e4], nY = `
  addEventListener("message", (e) => {
    if (e.data.event === "start") {
      setInterval(() => postMessage({ event: "keepAlive" }), e.data.interval);
    }
  });`;
      class nQ {
        get endPoint() {
          return this.socketAdapter.endPoint;
        }
        get timeout() {
          return this.socketAdapter.timeout;
        }
        get transport() {
          return this.socketAdapter.transport;
        }
        get heartbeatCallback() {
          return this.socketAdapter.heartbeatCallback;
        }
        get heartbeatIntervalMs() {
          return this.socketAdapter.heartbeatIntervalMs;
        }
        get heartbeatTimer() {
          return this.worker ? this._workerHeartbeatTimer : this.socketAdapter.heartbeatTimer;
        }
        get pendingHeartbeatRef() {
          return this.worker ? this._pendingWorkerHeartbeatRef : this.socketAdapter.pendingHeartbeatRef;
        }
        get reconnectTimer() {
          return this.socketAdapter.reconnectTimer;
        }
        get vsn() {
          return this.socketAdapter.vsn;
        }
        get encode() {
          return this.socketAdapter.encode;
        }
        get decode() {
          return this.socketAdapter.decode;
        }
        get reconnectAfterMs() {
          return this.socketAdapter.reconnectAfterMs;
        }
        get sendBuffer() {
          return this.socketAdapter.sendBuffer;
        }
        get stateChangeCallbacks() {
          return this.socketAdapter.stateChangeCallbacks;
        }
        constructor(e10, t10) {
          var r10;
          if (this.channels = [], this.accessTokenValue = null, this.accessToken = null, this.apiKey = null, this.httpEndpoint = "", this.headers = {}, this.params = {}, this.ref = 0, this.serializer = new nl(), this._manuallySetToken = false, this._authPromise = null, this._authGeneration = 0, this._workerHeartbeatTimer = void 0, this._pendingWorkerHeartbeatRef = null, this._pendingDisconnectTimer = null, this._disconnectOnEmptyChannelsAfterMs = 0, this._resolveFetch = (e11) => e11 ? (...t11) => e11(...t11) : (...e12) => fetch(...e12), !(null == (r10 = null == t10 ? void 0 : t10.params) ? void 0 : r10.apikey)) throw Error("API key is required to connect to Realtime");
          this.apiKey = t10.params.apikey;
          let n10 = this._initializeOptions(t10);
          this.socketAdapter = new nJ(e10, n10), this.httpEndpoint = nb(e10), this.fetch = this._resolveFetch(null == t10 ? void 0 : t10.fetch);
        }
        connect() {
          if (!(this.isConnecting() || this.isDisconnecting() || this.isConnected())) {
            this.accessToken && !this._authPromise && this._setAuthSafely("connect"), this._setupConnectionHandlers();
            try {
              this.socketAdapter.connect();
            } catch (t10) {
              let e10 = t10.message;
              throw Error(`WebSocket not available: ${e10}`);
            }
            this._handleNodeJsRaceCondition();
          }
        }
        endpointURL() {
          return this.socketAdapter.endPointURL();
        }
        async disconnect(e10, t10) {
          return (this._cancelPendingDisconnect(), this.isDisconnecting()) ? "ok" : await this.socketAdapter.disconnect(() => {
            clearInterval(this._workerHeartbeatTimer), this._terminateWorker();
          }, e10, t10);
        }
        getChannels() {
          return this.channels;
        }
        async removeChannel(e10) {
          let t10 = await e10.unsubscribe();
          return "ok" === t10 && e10.teardown(), t10;
        }
        async removeAllChannels() {
          let e10 = this.channels.map(async (e11) => {
            let t11 = await e11.unsubscribe();
            return e11.teardown(), t11;
          }), t10 = await Promise.all(e10);
          return await this.disconnect(), t10;
        }
        log(e10, t10, r10) {
          this.socketAdapter.log(e10, t10, r10);
        }
        hasLogger() {
          return this.socketAdapter.hasLogger();
        }
        connectionState() {
          return this.socketAdapter.connectionState() || "closed";
        }
        isConnected() {
          return this.socketAdapter.isConnected();
        }
        isConnecting() {
          return this.socketAdapter.isConnecting();
        }
        isDisconnecting() {
          return this.socketAdapter.isDisconnecting();
        }
        channel(e10, t10 = { config: {} }) {
          let r10 = `realtime:${e10}`, n10 = this.getChannels().find((e11) => e11.topic === r10);
          if (n10) return n10;
          {
            let r11 = new nK(`realtime:${e10}`, t10, this);
            return this._cancelPendingDisconnect(), this.channels.push(r11), r11;
          }
        }
        push(e10) {
          this.socketAdapter.push(e10);
        }
        async setAuth(e10 = null) {
          let t10 = ++this._authGeneration, r10 = this._performAuth(e10, t10);
          t10 === this._authGeneration && (this._authPromise = r10);
          try {
            await r10;
          } finally {
            this._authPromise === r10 && (this._authPromise = null);
          }
        }
        _isManualToken() {
          return this._manuallySetToken;
        }
        async sendHeartbeat() {
          this.socketAdapter.sendHeartbeat();
        }
        onHeartbeat(e10) {
          this.socketAdapter.heartbeatCallback = this._wrapHeartbeatCallback(e10);
        }
        _makeRef() {
          return this.socketAdapter.makeRef();
        }
        _remove(e10) {
          this.channels = this.channels.filter((t10) => t10.topic !== e10.topic), 0 === this.channels.length && (this.log("transport", "no channels remaining, scheduling disconnect"), this._schedulePendingDisconnect());
        }
        _schedulePendingDisconnect() {
          if (this._cancelPendingDisconnect(), 0 === this._disconnectOnEmptyChannelsAfterMs) {
            this.log("transport", "disconnecting immediately - no channels"), this.disconnect();
            return;
          }
          this._pendingDisconnectTimer = setTimeout(() => {
            this._pendingDisconnectTimer = null, 0 === this.channels.length && (this.log("transport", "deferred disconnect fired - no channels, disconnecting"), this.disconnect());
          }, this._disconnectOnEmptyChannelsAfterMs), this.log("transport", `deferred disconnect scheduled in ${this._disconnectOnEmptyChannelsAfterMs}ms`);
        }
        _cancelPendingDisconnect() {
          null !== this._pendingDisconnectTimer && (this.log("transport", "pending disconnect cancelled - channel activity detected"), clearTimeout(this._pendingDisconnectTimer), this._pendingDisconnectTimer = null);
        }
        async _performAuth(e10, t10) {
          let r10, n10 = false;
          if (e10) r10 = e10, n10 = true;
          else if (this.accessToken) try {
            r10 = await this.accessToken();
          } catch (e11) {
            this.log("error", "Error fetching access token from callback", e11), r10 = this.accessTokenValue;
          }
          else r10 = this.accessTokenValue;
          t10 === this._authGeneration && (this.accessToken ? this._manuallySetToken = false : n10 && (this._manuallySetToken = true), this.accessTokenValue != r10 && (this.accessTokenValue = r10, this.channels.forEach((e11) => {
            let t11 = { access_token: r10, version: "realtime-js/2.119.0" };
            e11.updateJoinPayload(t11), e11.joinedOnce && e11.channelAdapter.isJoined() && e11.channelAdapter.push(no.access_token, { access_token: r10 });
          })));
        }
        async _waitForAuthIfNeeded() {
          this._authPromise && await this._authPromise;
        }
        _setAuthSafely(e10 = "general") {
          this._isManualToken() || this.setAuth().catch((t10) => {
            this.log("error", `Error setting auth in ${e10}`, t10);
          });
        }
        _setupConnectionHandlers() {
          this.socketAdapter.onOpen(() => {
            (this._authPromise || (this.accessToken && !this.accessTokenValue ? this.setAuth() : Promise.resolve())).catch((e10) => {
              this.log("error", "error waiting for auth on connect", e10);
            }), this.worker && !this.workerRef && this._startWorkerHeartbeat();
          }), this.socketAdapter.onClose(() => {
            this.worker && this.workerRef && this._terminateWorker();
          }), this.socketAdapter.onMessage((e10) => {
            e10.ref && e10.ref === this._pendingWorkerHeartbeatRef && (this._pendingWorkerHeartbeatRef = null);
          });
        }
        _handleNodeJsRaceCondition() {
          this.socketAdapter.isConnected() && this.socketAdapter.getSocket().onConnOpen();
        }
        _wrapHeartbeatCallback(e10) {
          return (t10, r10) => {
            "disconnected" !== t10 && ("sent" == t10 && this._setAuthSafely(), e10 && e10(t10, r10));
          };
        }
        _startWorkerHeartbeat() {
          this.workerUrl ? this.log("worker", `starting worker for from ${this.workerUrl}`) : this.log("worker", "starting default worker");
          let e10 = this._workerObjectUrl(this.workerUrl);
          this.workerRef = new Worker(e10), this.workerRef.onerror = (e11) => {
            this.log("worker", "worker error", e11.message), this._terminateWorker(), this.disconnect();
          }, this.workerRef.onmessage = (e11) => {
            "keepAlive" === e11.data.event && this.sendHeartbeat();
          }, this.workerRef.postMessage({ event: "start", interval: this.heartbeatIntervalMs });
        }
        _terminateWorker() {
          this.workerRef && (this.log("worker", "terminating worker"), this.workerRef.terminate(), this.workerRef = void 0);
        }
        _workerObjectUrl(e10) {
          let t10;
          if (e10) t10 = e10;
          else {
            let e11 = new Blob([nY], { type: "application/javascript" });
            t10 = URL.createObjectURL(e11);
          }
          return t10;
        }
        _initializeOptions(e10) {
          var t10, r10, n10, s10, i10, a2, o2, l2, c2, u2, h2, d2;
          let p2, f2;
          this.worker = null != (t10 = null == e10 ? void 0 : e10.worker) && t10, this.accessToken = null != (r10 = null == e10 ? void 0 : e10.accessToken) ? r10 : null;
          let g2 = {};
          g2.timeout = null != (n10 = null == e10 ? void 0 : e10.timeout) ? n10 : 1e4, g2.heartbeatIntervalMs = null != (s10 = null == e10 ? void 0 : e10.heartbeatIntervalMs) ? s10 : 25e3, this._disconnectOnEmptyChannelsAfterMs = null != (i10 = null == e10 ? void 0 : e10.disconnectOnEmptyChannelsAfterMs) ? i10 : 2 * (null != (a2 = null == e10 ? void 0 : e10.heartbeatIntervalMs) ? a2 : 25e3), g2.transport = null != (o2 = null == e10 ? void 0 : e10.transport) ? o2 : nr.getWebSocketConstructor(), g2.params = null == e10 ? void 0 : e10.params, g2.logger = null == e10 ? void 0 : e10.logger, g2.heartbeatCallback = this._wrapHeartbeatCallback(null == e10 ? void 0 : e10.heartbeatCallback), g2.sessionStorage = null != (l2 = null == e10 ? void 0 : e10.sessionStorage) ? l2 : (function() {
            let e11;
            try {
              if ("u" > typeof globalThis && globalThis.sessionStorage) return globalThis.sessionStorage;
            } catch (e12) {
            }
            return e11 = /* @__PURE__ */ new Map(), { get length() {
              return e11.size;
            }, clear() {
              e11.clear();
            }, getItem: (t11) => e11.has(t11) ? e11.get(t11) : null, key(t11) {
              var r11;
              return null != (r11 = Array.from(e11.keys())[t11]) ? r11 : null;
            }, removeItem(t11) {
              e11.delete(t11);
            }, setItem(t11, r11) {
              e11.set(t11, String(r11));
            } };
          })(), g2.reconnectAfterMs = null != (c2 = null == e10 ? void 0 : e10.reconnectAfterMs) ? c2 : (e11) => nX[e11 - 1] || 1e4;
          let m2 = null != (u2 = null == e10 ? void 0 : e10.vsn) ? u2 : ns;
          switch (m2) {
            case nn:
              p2 = (e11, t11) => t11(JSON.stringify(e11)), f2 = (e11, t11) => t11(JSON.parse(e11));
              break;
            case ns:
              p2 = this.serializer.encode.bind(this.serializer), f2 = this.serializer.decode.bind(this.serializer);
              break;
            default:
              throw Error(`Unsupported serializer version: ${m2}`);
          }
          return g2.vsn = m2, g2.encode = null != (h2 = null == e10 ? void 0 : e10.encode) ? h2 : p2, g2.decode = null != (d2 = null == e10 ? void 0 : e10.decode) ? d2 : f2, g2.beforeReconnect = this._reconnectAuth.bind(this), ((null == e10 ? void 0 : e10.logLevel) || (null == e10 ? void 0 : e10.log_level)) && (this.logLevel = e10.logLevel || e10.log_level, g2.params = Object.assign(Object.assign({}, g2.params), { log_level: this.logLevel })), this.worker && (this.workerUrl = null == e10 ? void 0 : e10.workerUrl, g2.autoSendHeartbeat = !this.worker), g2;
        }
        async _reconnectAuth() {
          await this._waitForAuthIfNeeded(), this.isConnected() || this.connect();
        }
      }
      var nZ = class extends Error {
        constructor(e10, t10) {
          super(e10), this.name = "IcebergError", this.status = t10.status, this.icebergType = t10.icebergType, this.icebergCode = t10.icebergCode, this.details = t10.details, this.isCommitStateUnknown = "CommitStateUnknownException" === t10.icebergType || [500, 502, 504].includes(t10.status) && t10.icebergType?.includes("CommitState") === true;
        }
        isNotFound() {
          return 404 === this.status;
        }
        isConflict() {
          return 409 === this.status;
        }
        isAuthenticationTimeout() {
          return 419 === this.status;
        }
      };
      async function n0(e10) {
        return e10 && "none" !== e10.type ? "bearer" === e10.type ? { Authorization: `Bearer ${e10.token}` } : "header" === e10.type ? { [e10.name]: e10.value } : "custom" === e10.type ? await e10.getHeaders() : {} : {};
      }
      function n1(e10) {
        return e10.join("");
      }
      var n2 = class {
        constructor(e10, t10 = "") {
          this.client = e10, this.prefix = t10;
        }
        async listNamespaces(e10) {
          let t10 = e10 ? { parent: n1(e10.namespace) } : void 0;
          return (await this.client.request({ method: "GET", path: `${this.prefix}/namespaces`, query: t10 })).data.namespaces.map((e11) => ({ namespace: e11 }));
        }
        async createNamespace(e10, t10) {
          let r10 = { namespace: e10.namespace, properties: t10?.properties };
          return (await this.client.request({ method: "POST", path: `${this.prefix}/namespaces`, body: r10 })).data;
        }
        async dropNamespace(e10) {
          await this.client.request({ method: "DELETE", path: `${this.prefix}/namespaces/${n1(e10.namespace)}` });
        }
        async loadNamespaceMetadata(e10) {
          return { properties: (await this.client.request({ method: "GET", path: `${this.prefix}/namespaces/${n1(e10.namespace)}` })).data.properties };
        }
        async namespaceExists(e10) {
          try {
            return await this.client.request({ method: "HEAD", path: `${this.prefix}/namespaces/${n1(e10.namespace)}` }), true;
          } catch (e11) {
            if (e11 instanceof nZ && 404 === e11.status) return false;
            throw e11;
          }
        }
        async createNamespaceIfNotExists(e10, t10) {
          try {
            return await this.createNamespace(e10, t10);
          } catch (e11) {
            if (e11 instanceof nZ && 409 === e11.status) return;
            throw e11;
          }
        }
      };
      function n3(e10) {
        return e10.join("");
      }
      var n4 = class {
        constructor(e10, t10 = "", r10) {
          this.client = e10, this.prefix = t10, this.accessDelegation = r10;
        }
        async listTables(e10) {
          return (await this.client.request({ method: "GET", path: `${this.prefix}/namespaces/${n3(e10.namespace)}/tables` })).data.identifiers;
        }
        async createTable(e10, t10) {
          let r10 = {};
          return this.accessDelegation && (r10["X-Iceberg-Access-Delegation"] = this.accessDelegation), (await this.client.request({ method: "POST", path: `${this.prefix}/namespaces/${n3(e10.namespace)}/tables`, body: t10, headers: r10 })).data.metadata;
        }
        async updateTable(e10, t10) {
          let r10 = await this.client.request({ method: "POST", path: `${this.prefix}/namespaces/${n3(e10.namespace)}/tables/${e10.name}`, body: t10 });
          return { "metadata-location": r10.data["metadata-location"], metadata: r10.data.metadata };
        }
        async dropTable(e10, t10) {
          await this.client.request({ method: "DELETE", path: `${this.prefix}/namespaces/${n3(e10.namespace)}/tables/${e10.name}`, query: { purgeRequested: String(t10?.purge ?? false) } });
        }
        async loadTable(e10) {
          let t10 = {};
          return this.accessDelegation && (t10["X-Iceberg-Access-Delegation"] = this.accessDelegation), (await this.client.request({ method: "GET", path: `${this.prefix}/namespaces/${n3(e10.namespace)}/tables/${e10.name}`, headers: t10 })).data.metadata;
        }
        async tableExists(e10) {
          let t10 = {};
          this.accessDelegation && (t10["X-Iceberg-Access-Delegation"] = this.accessDelegation);
          try {
            return await this.client.request({ method: "HEAD", path: `${this.prefix}/namespaces/${n3(e10.namespace)}/tables/${e10.name}`, headers: t10 }), true;
          } catch (e11) {
            if (e11 instanceof nZ && 404 === e11.status) return false;
            throw e11;
          }
        }
        async createTableIfNotExists(e10, t10) {
          try {
            return await this.createTable(e10, t10);
          } catch (r10) {
            if (r10 instanceof nZ && 409 === r10.status) return await this.loadTable({ namespace: e10.namespace, name: t10.name });
            throw r10;
          }
        }
      }, n5 = class {
        constructor(e10) {
          var t10;
          let r10, n10 = "v1";
          e10.catalogName && (n10 += `/${e10.catalogName}`);
          let s10 = e10.baseUrl.endsWith("/") ? e10.baseUrl : `${e10.baseUrl}/`;
          this.client = (r10 = (t10 = { baseUrl: s10, auth: e10.auth, fetchImpl: e10.fetch }).fetchImpl ?? globalThis.fetch, { async request({ method: e11, path: n11, query: s11, body: i10, headers: a2 }) {
            let o2 = (function(e12, t11, r11) {
              let n12 = new URL(t11, e12);
              if (r11) for (let [e13, t12] of Object.entries(r11)) void 0 !== t12 && n12.searchParams.set(e13, t12);
              return n12.toString();
            })(t10.baseUrl, n11, s11), l2 = await n0(t10.auth), c2 = await r10(o2, { method: e11, headers: { ...i10 ? { "Content-Type": "application/json" } : {}, ...l2, ...a2 }, body: i10 ? JSON.stringify(i10) : void 0 }), u2 = await c2.text(), h2 = (c2.headers.get("content-type") || "").includes("application/json"), d2 = h2 && u2 ? JSON.parse(u2) : u2;
            if (!c2.ok) {
              let e12 = h2 ? d2 : void 0, t11 = e12?.error;
              throw new nZ(t11?.message ?? `Request failed with status ${c2.status}`, { status: c2.status, icebergType: t11?.type, icebergCode: t11?.code, details: e12 });
            }
            return { status: c2.status, headers: c2.headers, data: d2 };
          } }), this.accessDelegation = e10.accessDelegation?.join(","), this.namespaceOps = new n2(this.client, n10), this.tableOps = new n4(this.client, n10, this.accessDelegation);
        }
        async listNamespaces(e10) {
          return this.namespaceOps.listNamespaces(e10);
        }
        async createNamespace(e10, t10) {
          return this.namespaceOps.createNamespace(e10, t10);
        }
        async dropNamespace(e10) {
          await this.namespaceOps.dropNamespace(e10);
        }
        async loadNamespaceMetadata(e10) {
          return this.namespaceOps.loadNamespaceMetadata(e10);
        }
        async listTables(e10) {
          return this.tableOps.listTables(e10);
        }
        async createTable(e10, t10) {
          return this.tableOps.createTable(e10, t10);
        }
        async updateTable(e10, t10) {
          return this.tableOps.updateTable(e10, t10);
        }
        async dropTable(e10, t10) {
          await this.tableOps.dropTable(e10, t10);
        }
        async loadTable(e10) {
          return this.tableOps.loadTable(e10);
        }
        async namespaceExists(e10) {
          return this.namespaceOps.namespaceExists(e10);
        }
        async tableExists(e10) {
          return this.tableOps.tableExists(e10);
        }
        async createNamespaceIfNotExists(e10, t10) {
          return this.namespaceOps.createNamespaceIfNotExists(e10, t10);
        }
        async createTableIfNotExists(e10, t10) {
          return this.tableOps.createTableIfNotExists(e10, t10);
        }
      };
      function n6(e10) {
        return (n6 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(e11) {
          return typeof e11;
        } : function(e11) {
          return e11 && "function" == typeof Symbol && e11.constructor === Symbol && e11 !== Symbol.prototype ? "symbol" : typeof e11;
        })(e10);
      }
      function n8(e10, t10) {
        var r10 = Object.keys(e10);
        if (Object.getOwnPropertySymbols) {
          var n10 = Object.getOwnPropertySymbols(e10);
          t10 && (n10 = n10.filter(function(t11) {
            return Object.getOwnPropertyDescriptor(e10, t11).enumerable;
          })), r10.push.apply(r10, n10);
        }
        return r10;
      }
      function n9(e10) {
        for (var t10 = 1; t10 < arguments.length; t10++) {
          var r10 = null != arguments[t10] ? arguments[t10] : {};
          t10 % 2 ? n8(Object(r10), true).forEach(function(t11) {
            !(function(e11, t12, r11) {
              var n10;
              (n10 = (function(e12, t13) {
                if ("object" != n6(e12) || !e12) return e12;
                var r12 = e12[Symbol.toPrimitive];
                if (void 0 !== r12) {
                  var n11 = r12.call(e12, t13 || "default");
                  if ("object" != n6(n11)) return n11;
                  throw TypeError("@@toPrimitive must return a primitive value.");
                }
                return ("string" === t13 ? String : Number)(e12);
              })(t12, "string"), (t12 = "symbol" == n6(n10) ? n10 : n10 + "") in e11) ? Object.defineProperty(e11, t12, { value: r11, enumerable: true, configurable: true, writable: true }) : e11[t12] = r11;
            })(e10, t11, r10[t11]);
          }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e10, Object.getOwnPropertyDescriptors(r10)) : n8(Object(r10)).forEach(function(t11) {
            Object.defineProperty(e10, t11, Object.getOwnPropertyDescriptor(r10, t11));
          });
        }
        return e10;
      }
      var n7 = class extends Error {
        constructor(e10, t10 = "storage", r10, n10) {
          super(e10), this.__isStorageError = true, this.namespace = t10, this.name = "vectors" === t10 ? "StorageVectorsError" : "StorageError", this.status = r10, this.statusCode = n10;
        }
        toJSON() {
          return { name: this.name, message: this.message, status: this.status, statusCode: this.statusCode };
        }
      };
      function se(e10) {
        return "object" == typeof e10 && null !== e10 && "__isStorageError" in e10;
      }
      var st = class extends n7 {
        constructor(e10, t10, r10, n10 = "storage", s10) {
          super(e10, n10, t10, r10), this.name = "vectors" === n10 ? "StorageVectorsApiError" : "StorageApiError", this.status = t10, this.statusCode = r10, this.code = s10;
        }
        toJSON() {
          return n9(n9({}, super.toJSON()), {}, { code: this.code });
        }
      }, sr = class extends n7 {
        constructor(e10, t10, r10 = "storage") {
          super(e10, r10), this.name = "vectors" === r10 ? "StorageVectorsUnknownError" : "StorageUnknownError", this.originalError = t10;
        }
      };
      function sn(e10, t10, r10) {
        let n10 = n9({}, e10), s10 = t10.toLowerCase();
        for (let e11 of Object.keys(n10)) e11.toLowerCase() === s10 && delete n10[e11];
        return n10[s10] = r10, n10;
      }
      let ss = (e10) => {
        if (Array.isArray(e10)) return e10.map((e11) => ss(e11));
        if ("function" == typeof e10 || e10 !== Object(e10)) return e10;
        let t10 = {};
        return Object.entries(e10).forEach(([e11, r10]) => {
          t10[e11.replace(/([-_][a-z])/gi, (e12) => e12.toUpperCase().replace(/[-_]/g, ""))] = ss(r10);
        }), t10;
      }, si = (e10) => e10.split("/").map(encodeURIComponent).join("/"), sa = (e10) => {
        if ("object" == typeof e10 && null !== e10) {
          if ("string" == typeof e10.msg) return e10.msg;
          if ("string" == typeof e10.message) return e10.message;
          if ("string" == typeof e10.error_description) return e10.error_description;
          if ("string" == typeof e10.error) return e10.error;
          if ("object" == typeof e10.error && null !== e10.error) {
            let t10 = e10.error;
            if ("string" == typeof t10.message) return t10.message;
          }
        }
        return JSON.stringify(e10);
      }, so = async (e10, t10, r10, n10) => {
        if (null !== e10 && "object" == typeof e10 && "json" in e10 && "function" == typeof e10.json) {
          let r11 = parseInt(String(e10.status), 10);
          Number.isFinite(r11) || (r11 = 500), e10.json().then((e11) => {
            let s10 = (null == e11 ? void 0 : e11.statusCode) || (null == e11 ? void 0 : e11.code) || r11 + "";
            t10(new st(sa(e11), r11, s10, n10, null == e11 ? void 0 : e11.code));
          }).catch(() => {
            let s10 = r11 + "";
            t10(new st(e10.statusText || `HTTP ${r11} error`, r11, s10, n10));
          });
        } else t10(new sr(sa(e10), e10, n10));
      };
      async function sl(e10, t10, r10, n10, s10, i10, a2) {
        return new Promise((o2, l2) => {
          e10(r10, ((e11, t11, r11, n11) => {
            let s11 = { method: e11, headers: (null == t11 ? void 0 : t11.headers) || {} };
            if ("GET" === e11 || "HEAD" === e11 || !n11) return n9(n9({}, s11), r11);
            if (((e12) => {
              if ("object" != typeof e12 || null === e12) return false;
              let t12 = Object.getPrototypeOf(e12);
              return (null === t12 || t12 === Object.prototype || null === Object.getPrototypeOf(t12)) && !(Symbol.toStringTag in e12) && !(Symbol.iterator in e12);
            })(n11)) {
              var i11;
              let e12, r12 = (null == t11 ? void 0 : t11.headers) || {};
              for (let [t12, n12] of Object.entries(r12)) "content-type" === t12.toLowerCase() && (e12 = n12);
              s11.headers = sn(r12, "Content-Type", null != (i11 = e12) ? i11 : "application/json"), s11.body = JSON.stringify(n11);
            } else s11.body = n11;
            return (null == t11 ? void 0 : t11.duplex) && (s11.duplex = t11.duplex), n9(n9({}, s11), r11);
          })(t10, n10, s10, i10)).then((e11) => {
            if (!e11.ok) throw e11;
            if (null == n10 ? void 0 : n10.noResolveJson) return e11;
            if ("vectors" === a2) {
              let t11 = e11.headers.get("content-type");
              if ("0" === e11.headers.get("content-length") || 204 === e11.status || !t11 || !t11.includes("application/json")) return {};
            }
            return e11.json();
          }).then((e11) => o2(e11)).catch((e11) => so(e11, l2, n10, a2));
        });
      }
      function sc(e10 = "storage") {
        return { get: async (t10, r10, n10, s10) => sl(t10, "GET", r10, n10, s10, void 0, e10), post: async (t10, r10, n10, s10, i10) => sl(t10, "POST", r10, s10, i10, n10, e10), put: async (t10, r10, n10, s10, i10) => sl(t10, "PUT", r10, s10, i10, n10, e10), head: async (t10, r10, n10, s10) => sl(t10, "HEAD", r10, n9(n9({}, n10), {}, { noResolveJson: true }), s10, void 0, e10), remove: async (t10, r10, n10, s10, i10) => sl(t10, "DELETE", r10, s10, i10, n10, e10) };
      }
      let { get: su, post: sh, put: sd, head: sp, remove: sf } = sc("storage"), sg = sc("vectors");
      var sm = class {
        constructor(e10, t10 = {}, r10, n10 = "storage") {
          this.shouldThrowOnError = false, this.url = e10, this.headers = (function(e11) {
            let t11 = {};
            for (let [r11, n11] of Object.entries(e11)) t11[r11.toLowerCase()] = n11;
            return t11;
          })(t10), this.fetch = r10 ? (...e11) => r10(...e11) : (...e11) => fetch(...e11), this.namespace = n10;
        }
        throwOnError() {
          return this.shouldThrowOnError = true, this;
        }
        setHeader(e10, t10) {
          return this.headers = sn(this.headers, e10, t10), this;
        }
        async handleOperation(e10) {
          try {
            return { data: await e10(), error: null };
          } catch (e11) {
            if (this.shouldThrowOnError) throw e11;
            if (se(e11)) return { data: null, error: e11 };
            throw e11;
          }
        }
      };
      r = Symbol.toStringTag;
      var sy = class {
        constructor(e10, t10) {
          this.downloadFn = e10, this.shouldThrowOnError = t10, this[r] = "StreamDownloadBuilder", this.promise = null;
        }
        then(e10, t10) {
          return this.getPromise().then(e10, t10);
        }
        catch(e10) {
          return this.getPromise().catch(e10);
        }
        finally(e10) {
          return this.getPromise().finally(e10);
        }
        getPromise() {
          return this.promise || (this.promise = this.execute()), this.promise;
        }
        async execute() {
          try {
            return { data: (await this.downloadFn()).body, error: null };
          } catch (e10) {
            if (this.shouldThrowOnError) throw e10;
            if (se(e10)) return { data: null, error: e10 };
            throw e10;
          }
        }
      };
      n = Symbol.toStringTag;
      var sb = class {
        constructor(e10, t10) {
          this.downloadFn = e10, this.shouldThrowOnError = t10, this[n] = "BlobDownloadBuilder", this.promise = null;
        }
        asStream() {
          return new sy(this.downloadFn, this.shouldThrowOnError);
        }
        then(e10, t10) {
          return this.getPromise().then(e10, t10);
        }
        catch(e10) {
          return this.getPromise().catch(e10);
        }
        finally(e10) {
          return this.getPromise().finally(e10);
        }
        getPromise() {
          return this.promise || (this.promise = this.execute()), this.promise;
        }
        async execute() {
          try {
            return { data: await (await this.downloadFn()).blob(), error: null };
          } catch (e10) {
            if (this.shouldThrowOnError) throw e10;
            if (se(e10)) return { data: null, error: e10 };
            throw e10;
          }
        }
      };
      let sv = { limit: 100, offset: 0, sortBy: { column: "name", order: "asc" } }, sw = { cacheControl: "3600", contentType: "text/plain;charset=UTF-8", upsert: false };
      function s_(e10) {
        let t10 = Object.fromEntries(Object.entries(null != e10 ? e10 : {}).filter(([, e11]) => void 0 !== e11));
        return n9(n9({}, sw), t10);
      }
      var sS = class extends sm {
        constructor(e10, t10 = {}, r10, n10) {
          super(e10, t10, n10, "storage"), this.bucketId = r10;
        }
        async uploadOrUpdate(e10, t10, r10, n10) {
          var s10 = this;
          return s10.handleOperation(async () => {
            let i10, a2 = s_(n10), o2 = n9(n9({}, s10.headers), "POST" === e10 && { "x-upsert": String(a2.upsert) }), l2 = a2.metadata;
            if ("u" > typeof Blob && r10 instanceof Blob || "u" > typeof FormData && r10 instanceof FormData ? i10 = s10.prepareUploadFormData(r10, a2) : (i10 = r10, o2["cache-control"] = `max-age=${a2.cacheControl}`, o2["content-type"] = a2.contentType, a2.contentEncoding && (o2["content-encoding"] = a2.contentEncoding), l2 && (o2["x-metadata"] = s10.toBase64(s10.encodeMetadata(l2))), ("u" > typeof ReadableStream && i10 instanceof ReadableStream || i10 && "object" == typeof i10 && "pipe" in i10 && "function" == typeof i10.pipe) && !a2.duplex && (a2.duplex = "half")), null == n10 ? void 0 : n10.headers) for (let [e11, t11] of Object.entries(n10.headers)) o2 = sn(o2, e11, t11);
            let c2 = s10._removeEmptyFolders(t10), u2 = s10._getFinalPath(c2), h2 = await ("PUT" == e10 ? sd : sh)(s10.fetch, `${s10.url}/object/${u2}`, i10, n9({ headers: o2 }, (null == a2 ? void 0 : a2.duplex) ? { duplex: a2.duplex } : {}));
            return { path: c2, id: h2.Id, fullPath: h2.Key };
          });
        }
        async upload(e10, t10, r10) {
          return this.uploadOrUpdate("POST", e10, t10, r10);
        }
        async uploadToSignedUrl(e10, t10, r10, n10) {
          var s10 = this;
          let i10 = s10._removeEmptyFolders(e10), a2 = s10._getFinalPath(i10), o2 = new URL(s10.url + `/object/upload/sign/${a2}`);
          return o2.searchParams.set("token", t10), s10.handleOperation(async () => {
            let e11, t11 = s_(n10), a3 = n9(n9({}, s10.headers), { "x-upsert": String(t11.upsert) }), l2 = t11.metadata;
            if ("u" > typeof Blob && r10 instanceof Blob || "u" > typeof FormData && r10 instanceof FormData ? e11 = s10.prepareUploadFormData(r10, t11) : (e11 = r10, a3["cache-control"] = `max-age=${t11.cacheControl}`, a3["content-type"] = t11.contentType, t11.contentEncoding && (a3["content-encoding"] = t11.contentEncoding), l2 && (a3["x-metadata"] = s10.toBase64(s10.encodeMetadata(l2))), ("u" > typeof ReadableStream && e11 instanceof ReadableStream || e11 && "object" == typeof e11 && "pipe" in e11 && "function" == typeof e11.pipe) && !t11.duplex && (t11.duplex = "half")), null == n10 ? void 0 : n10.headers) for (let [e12, t12] of Object.entries(n10.headers)) a3 = sn(a3, e12, t12);
            return { path: i10, fullPath: (await sd(s10.fetch, o2.toString(), e11, n9({ headers: a3 }, (null == t11 ? void 0 : t11.duplex) ? { duplex: t11.duplex } : {}))).Key };
          });
        }
        async createSignedUploadUrl(e10, t10) {
          var r10 = this;
          return r10.handleOperation(async () => {
            let n10 = r10._getFinalPath(e10), s10 = n9({}, r10.headers);
            (null == t10 ? void 0 : t10.upsert) && (s10["x-upsert"] = "true");
            let i10 = await sh(r10.fetch, `${r10.url}/object/upload/sign/${n10}`, {}, { headers: s10 }), a2 = new URL(r10.url + i10.url), o2 = a2.searchParams.get("token");
            if (!o2) throw new n7("No token returned by API");
            return { signedUrl: a2.toString(), path: e10, token: o2 };
          });
        }
        async update(e10, t10, r10) {
          return this.uploadOrUpdate("PUT", e10, t10, r10);
        }
        async move(e10, t10, r10) {
          var n10 = this;
          return n10.handleOperation(async () => await sh(n10.fetch, `${n10.url}/object/move`, { bucketId: n10.bucketId, sourceKey: e10, destinationKey: t10, destinationBucket: null == r10 ? void 0 : r10.destinationBucket, sourceVersionId: null == r10 ? void 0 : r10.sourceVersionId }, { headers: n10.headers }));
        }
        async copy(e10, t10, r10) {
          var n10 = this;
          return n10.handleOperation(async () => ({ path: (await sh(n10.fetch, `${n10.url}/object/copy`, { bucketId: n10.bucketId, sourceKey: e10, destinationKey: t10, destinationBucket: null == r10 ? void 0 : r10.destinationBucket, sourceVersionId: null == r10 ? void 0 : r10.sourceVersionId, copyMetadata: "boolean" == typeof (null == r10 ? void 0 : r10.copyMetadata) ? r10.copyMetadata : void 0, metadata: (null == r10 ? void 0 : r10.copyMetadata) === false ? r10.metadata : void 0 }, { headers: n10.headers })).Key }));
        }
        async createSignedUrl(e10, t10, r10) {
          var n10 = this;
          return n10.handleOperation(async () => {
            let s10 = n10._getFinalPath(e10), i10 = "object" == typeof (null == r10 ? void 0 : r10.transform) && null !== r10.transform && Object.keys(r10.transform).length > 0, a2 = await sh(n10.fetch, `${n10.url}/object/sign/${s10}`, n9(n9({ expiresIn: t10 }, i10 ? { transform: r10.transform } : {}), (null == r10 ? void 0 : r10.versionId) != null ? { versionId: r10.versionId } : {}), { headers: n10.headers }), o2 = new URLSearchParams();
            (null == r10 ? void 0 : r10.download) && o2.set("download", true === r10.download ? "" : r10.download), (null == r10 ? void 0 : r10.cacheNonce) != null && o2.set("cacheNonce", String(r10.cacheNonce));
            let l2 = o2.toString();
            return { signedUrl: encodeURI(`${n10.url}${a2.signedURL}${l2 ? `&${l2}` : ""}`) };
          });
        }
        async createSignedUrls(e10, t10, r10) {
          var n10 = this;
          return n10.handleOperation(async () => {
            let s10 = await sh(n10.fetch, `${n10.url}/object/sign/${n10.bucketId}`, { expiresIn: t10, paths: e10 }, { headers: n10.headers }), i10 = new URLSearchParams();
            (null == r10 ? void 0 : r10.download) && i10.set("download", true === r10.download ? "" : r10.download), (null == r10 ? void 0 : r10.cacheNonce) != null && i10.set("cacheNonce", String(r10.cacheNonce));
            let a2 = i10.toString();
            return s10.map((e11) => n9(n9({}, e11), {}, { signedUrl: e11.signedURL ? encodeURI(`${n10.url}${e11.signedURL}${a2 ? `&${a2}` : ""}`) : null }));
          });
        }
        download(e10, t10, r10) {
          let n10 = "object" == typeof (null == t10 ? void 0 : t10.transform) && null !== t10.transform && Object.keys(t10.transform).length > 0 ? "render/image/authenticated" : "object", s10 = new URLSearchParams();
          (null == t10 ? void 0 : t10.transform) && this.applyTransformOptsToQuery(s10, t10.transform), (null == t10 ? void 0 : t10.cacheNonce) != null && s10.set("cacheNonce", String(t10.cacheNonce)), (null == t10 ? void 0 : t10.versionId) != null && s10.set("versionId", String(t10.versionId));
          let i10 = s10.toString(), a2 = this._getFinalPath(e10);
          return new sb(() => su(this.fetch, `${this.url}/${n10}/${a2}${i10 ? `?${i10}` : ""}`, { headers: this.headers, noResolveJson: true }, r10), this.shouldThrowOnError);
        }
        async info(e10, t10) {
          var r10 = this;
          let n10 = r10._getFinalPath(e10), s10 = new URLSearchParams();
          (null == t10 ? void 0 : t10.versionId) != null && s10.set("versionId", String(t10.versionId));
          let i10 = s10.toString();
          return r10.handleOperation(async () => ss(await su(r10.fetch, `${r10.url}/object/info/${n10}${i10 ? `?${i10}` : ""}`, { headers: r10.headers })));
        }
        async exists(e10) {
          let { error: t10 } = await this.info(e10);
          if (!t10) return { data: true, error: null };
          if (t10 instanceof st && ("NoSuchKey" === t10.code || 404 === t10.status && void 0 === t10.code)) return { data: false, error: t10 };
          throw t10;
        }
        getPublicUrl(e10, t10) {
          let r10 = this._getFinalPath(e10), n10 = new URLSearchParams();
          (null == t10 ? void 0 : t10.download) && n10.set("download", true === t10.download ? "" : t10.download), (null == t10 ? void 0 : t10.transform) && this.applyTransformOptsToQuery(n10, t10.transform), (null == t10 ? void 0 : t10.cacheNonce) != null && n10.set("cacheNonce", String(t10.cacheNonce)), (null == t10 ? void 0 : t10.versionId) != null && n10.set("versionId", String(t10.versionId));
          let s10 = n10.toString(), i10 = "object" == typeof (null == t10 ? void 0 : t10.transform) && null !== t10.transform && Object.keys(t10.transform).length > 0 ? "render/image" : "object";
          return { data: { publicUrl: encodeURI(`${this.url}/${i10}/public/${r10}`) + (s10 ? `?${s10}` : "") } };
        }
        async remove(e10) {
          var t10 = this;
          return t10.handleOperation(async () => await sf(t10.fetch, `${t10.url}/object/${t10.bucketId}`, { prefixes: e10 }, { headers: t10.headers }));
        }
        async purgeCache(e10, t10, r10) {
          var n10 = this;
          return n10.handleOperation(async () => {
            let s10 = si(n10._getFinalPath(e10)), i10 = new URLSearchParams();
            (null == t10 ? void 0 : t10.transformations) && i10.set("transformations", "true");
            let a2 = i10.toString();
            return await sf(n10.fetch, `${n10.url}/cdn/${s10}${a2 ? `?${a2}` : ""}`, {}, { headers: n10.headers }, r10);
          });
        }
        async list(e10, t10, r10) {
          var n10 = this;
          return n10.handleOperation(async () => {
            let s10 = (null == t10 ? void 0 : t10.sortBy) ? n9(n9({}, sv.sortBy), t10.sortBy) : sv.sortBy, i10 = n9(n9(n9({}, sv), t10), {}, { sortBy: s10, prefix: e10 || "" });
            return await sh(n10.fetch, `${n10.url}/object/list/${n10.bucketId}`, i10, { headers: n10.headers }, r10);
          });
        }
        async listV2(e10, t10) {
          var r10 = this;
          return r10.handleOperation(async () => {
            let n10 = n9({}, e10);
            return await sh(r10.fetch, `${r10.url}/object/list-v2/${r10.bucketId}`, n10, { headers: r10.headers }, t10);
          });
        }
        prepareUploadFormData(e10, t10) {
          let r10 = new FormData(), n10 = [];
          for (let [s10, i10] of (e10 instanceof FormData ? e10.forEach((e11, t11) => {
            "string" == typeof e11 ? r10.append(t11, e11) : n10.push([t11, e11]);
          }) : n10.push(["", e10]), r10.has("cacheControl") || r10.append("cacheControl", t10.cacheControl), t10.metadata && !r10.has("metadata") && r10.append("metadata", this.encodeMetadata(t10.metadata)), t10.contentEncoding && !r10.has("contentEncoding") && r10.append("contentEncoding", t10.contentEncoding), n10)) r10.append(s10, i10);
          return r10;
        }
        encodeMetadata(e10) {
          return JSON.stringify(e10);
        }
        toBase64(e10) {
          return "u" > typeof Buffer ? Buffer.from(e10).toString("base64") : btoa(e10);
        }
        _getFinalPath(e10) {
          return `${this.bucketId}/${e10.replace(/^\/+/, "")}`;
        }
        _removeEmptyFolders(e10) {
          return e10.replace(/^\/|\/$/g, "").replace(/\/+/g, "/");
        }
        applyTransformOptsToQuery(e10, t10) {
          return t10.width && e10.set("width", t10.width.toString()), t10.height && e10.set("height", t10.height.toString()), t10.resize && e10.set("resize", t10.resize), t10.format && e10.set("format", t10.format), t10.quality && e10.set("quality", t10.quality.toString()), e10;
        }
      };
      let sE = { "X-Client-Info": "storage-js/2.119.0" };
      var sk = class extends sm {
        constructor(e10, t10 = {}, r10, n10) {
          let s10 = new URL(e10);
          (null == n10 ? void 0 : n10.useNewHostname) && /supabase\.(co|in|red)$/.test(s10.hostname) && !s10.hostname.includes("storage.supabase.") && (s10.hostname = s10.hostname.replace("supabase.", "storage.supabase.")), super(s10.href.replace(/\/$/, ""), n9(n9({}, sE), t10), r10, "storage");
        }
        async listBuckets(e10) {
          var t10 = this;
          return t10.handleOperation(async () => {
            let r10 = t10.listBucketOptionsToQueryString(e10);
            return await su(t10.fetch, `${t10.url}/bucket${r10}`, { headers: t10.headers });
          });
        }
        async getBucket(e10) {
          var t10 = this;
          return t10.handleOperation(async () => await su(t10.fetch, `${t10.url}/bucket/${e10}`, { headers: t10.headers }));
        }
        async createBucket(e10, t10 = { public: false }) {
          var r10 = this;
          return r10.handleOperation(async () => await sh(r10.fetch, `${r10.url}/bucket`, { id: e10, name: e10, type: t10.type, public: t10.public, file_size_limit: t10.fileSizeLimit, allowed_mime_types: t10.allowedMimeTypes, versioning_status: t10.versioningStatus }, { headers: r10.headers }));
        }
        async updateBucket(e10, t10) {
          var r10 = this;
          return r10.handleOperation(async () => await sd(r10.fetch, `${r10.url}/bucket/${e10}`, { id: e10, name: e10, public: t10.public, file_size_limit: t10.fileSizeLimit, allowed_mime_types: t10.allowedMimeTypes, versioning_status: t10.versioningStatus }, { headers: r10.headers }));
        }
        async emptyBucket(e10) {
          var t10 = this;
          return t10.handleOperation(async () => await sh(t10.fetch, `${t10.url}/bucket/${e10}/empty`, {}, { headers: t10.headers }));
        }
        async deleteBucket(e10) {
          var t10 = this;
          return t10.handleOperation(async () => await sf(t10.fetch, `${t10.url}/bucket/${e10}`, {}, { headers: t10.headers }));
        }
        async getBucketLifecycle(e10) {
          var t10 = this;
          return t10.handleOperation(async () => await su(t10.fetch, t10.bucketLifecycleUrl(e10), { headers: t10.headers }));
        }
        async updateBucketLifecycle(e10, t10) {
          var r10 = this;
          return r10.handleOperation(async () => await sd(r10.fetch, r10.bucketLifecycleUrl(e10), t10, { headers: r10.headers }));
        }
        async deleteBucketLifecycle(e10) {
          var t10 = this;
          return t10.handleOperation(async () => await sf(t10.fetch, t10.bucketLifecycleUrl(e10), {}, { headers: t10.headers }));
        }
        async purgeBucketCache(e10, t10, r10) {
          var n10 = this;
          return n10.handleOperation(async () => {
            let s10 = new URLSearchParams();
            (null == t10 ? void 0 : t10.transformations) && s10.set("transformations", "true");
            let i10 = s10.toString();
            return await sf(n10.fetch, `${n10.url}/cdn/${si(e10)}${i10 ? `?${i10}` : ""}`, {}, { headers: n10.headers }, r10);
          });
        }
        bucketLifecycleUrl(e10) {
          return `${this.url}/bucket/${si(e10)}/lifecycle`;
        }
        listBucketOptionsToQueryString(e10) {
          let t10 = {};
          return e10 && ("limit" in e10 && (t10.limit = String(e10.limit)), "offset" in e10 && (t10.offset = String(e10.offset)), e10.search && (t10.search = e10.search), e10.sortColumn && (t10.sortColumn = e10.sortColumn), e10.sortOrder && (t10.sortOrder = e10.sortOrder)), Object.keys(t10).length > 0 ? "?" + new URLSearchParams(t10).toString() : "";
        }
      }, sT = class extends sm {
        constructor(e10, t10 = {}, r10) {
          super(e10.replace(/\/$/, ""), n9(n9({}, sE), t10), r10, "storage");
        }
        async createBucket(e10) {
          var t10 = this;
          return t10.handleOperation(async () => await sh(t10.fetch, `${t10.url}/bucket`, { name: e10 }, { headers: t10.headers }));
        }
        async listBuckets(e10) {
          var t10 = this;
          return t10.handleOperation(async () => {
            let r10 = new URLSearchParams();
            (null == e10 ? void 0 : e10.limit) !== void 0 && r10.set("limit", e10.limit.toString()), (null == e10 ? void 0 : e10.offset) !== void 0 && r10.set("offset", e10.offset.toString()), (null == e10 ? void 0 : e10.sortColumn) && r10.set("sortColumn", e10.sortColumn), (null == e10 ? void 0 : e10.sortOrder) && r10.set("sortOrder", e10.sortOrder), (null == e10 ? void 0 : e10.search) && r10.set("search", e10.search);
            let n10 = r10.toString(), s10 = n10 ? `${t10.url}/bucket?${n10}` : `${t10.url}/bucket`;
            return await su(t10.fetch, s10, { headers: t10.headers });
          });
        }
        async deleteBucket(e10) {
          var t10 = this;
          return t10.handleOperation(async () => await sf(t10.fetch, `${t10.url}/bucket/${e10}`, {}, { headers: t10.headers }));
        }
        from(e10) {
          var t10 = this;
          if (!(!(!e10 || "string" != typeof e10 || 0 === e10.length || e10.length > 100 || e10.trim() !== e10 || e10.includes("/") || e10.includes("\\")) && /^[\w!.\*'() &$@=;:+,?-]+$/.test(e10))) throw new n7("Invalid bucket name: File, folder, and bucket names must follow AWS object key naming guidelines and should avoid the use of any other characters.");
          let r10 = new n5({ baseUrl: this.url, catalogName: e10, auth: { type: "custom", getHeaders: async () => t10.headers }, fetch: this.fetch }), n10 = this.shouldThrowOnError;
          return new Proxy(r10, { get(e11, t11) {
            let r11 = e11[t11];
            return "function" != typeof r11 ? r11 : async (...t12) => {
              try {
                return { data: await r11.apply(e11, t12), error: null };
              } catch (e12) {
                if (n10) throw e12;
                return { data: null, error: e12 };
              }
            };
          } });
        }
      }, sR = class extends sm {
        constructor(e10, t10 = {}, r10) {
          super(e10.replace(/\/$/, ""), n9(n9({}, sE), {}, { "Content-Type": "application/json" }, t10), r10, "vectors");
        }
        async createIndex(e10) {
          var t10 = this;
          return t10.handleOperation(async () => await sg.post(t10.fetch, `${t10.url}/CreateIndex`, e10, { headers: t10.headers }) || {});
        }
        async getIndex(e10, t10) {
          var r10 = this;
          return r10.handleOperation(async () => await sg.post(r10.fetch, `${r10.url}/GetIndex`, { vectorBucketName: e10, indexName: t10 }, { headers: r10.headers }));
        }
        async listIndexes(e10) {
          var t10 = this;
          return t10.handleOperation(async () => await sg.post(t10.fetch, `${t10.url}/ListIndexes`, e10, { headers: t10.headers }));
        }
        async deleteIndex(e10, t10) {
          var r10 = this;
          return r10.handleOperation(async () => await sg.post(r10.fetch, `${r10.url}/DeleteIndex`, { vectorBucketName: e10, indexName: t10 }, { headers: r10.headers }) || {});
        }
      }, sP = class extends sm {
        constructor(e10, t10 = {}, r10) {
          super(e10.replace(/\/$/, ""), n9(n9({}, sE), {}, { "Content-Type": "application/json" }, t10), r10, "vectors");
        }
        async putVectors(e10) {
          var t10 = this;
          if (e10.vectors.length < 1 || e10.vectors.length > 500) throw Error("Vector batch size must be between 1 and 500 items");
          return t10.handleOperation(async () => await sg.post(t10.fetch, `${t10.url}/PutVectors`, e10, { headers: t10.headers }) || {});
        }
        async getVectors(e10) {
          var t10 = this;
          return t10.handleOperation(async () => await sg.post(t10.fetch, `${t10.url}/GetVectors`, e10, { headers: t10.headers }));
        }
        async listVectors(e10) {
          var t10 = this;
          if (void 0 !== e10.segmentCount) {
            if (e10.segmentCount < 1 || e10.segmentCount > 16) throw Error("segmentCount must be between 1 and 16");
            if (void 0 !== e10.segmentIndex && (e10.segmentIndex < 0 || e10.segmentIndex >= e10.segmentCount)) throw Error(`segmentIndex must be between 0 and ${e10.segmentCount - 1}`);
          }
          return t10.handleOperation(async () => await sg.post(t10.fetch, `${t10.url}/ListVectors`, e10, { headers: t10.headers }));
        }
        async queryVectors(e10) {
          var t10 = this;
          return t10.handleOperation(async () => await sg.post(t10.fetch, `${t10.url}/QueryVectors`, e10, { headers: t10.headers }));
        }
        async deleteVectors(e10) {
          var t10 = this;
          if (e10.keys.length < 1 || e10.keys.length > 500) throw Error("Keys batch size must be between 1 and 500 items");
          return t10.handleOperation(async () => await sg.post(t10.fetch, `${t10.url}/DeleteVectors`, e10, { headers: t10.headers }) || {});
        }
      }, sx = class extends sm {
        constructor(e10, t10 = {}, r10) {
          super(e10.replace(/\/$/, ""), n9(n9({}, sE), {}, { "Content-Type": "application/json" }, t10), r10, "vectors");
        }
        async createBucket(e10) {
          var t10 = this;
          return t10.handleOperation(async () => await sg.post(t10.fetch, `${t10.url}/CreateVectorBucket`, { vectorBucketName: e10 }, { headers: t10.headers }) || {});
        }
        async getBucket(e10) {
          var t10 = this;
          return t10.handleOperation(async () => await sg.post(t10.fetch, `${t10.url}/GetVectorBucket`, { vectorBucketName: e10 }, { headers: t10.headers }));
        }
        async listBuckets(e10 = {}) {
          var t10 = this;
          return t10.handleOperation(async () => await sg.post(t10.fetch, `${t10.url}/ListVectorBuckets`, e10, { headers: t10.headers }));
        }
        async deleteBucket(e10) {
          var t10 = this;
          return t10.handleOperation(async () => await sg.post(t10.fetch, `${t10.url}/DeleteVectorBucket`, { vectorBucketName: e10 }, { headers: t10.headers }) || {});
        }
      }, sA = class extends sx {
        constructor(e10, t10 = {}) {
          super(e10, t10.headers || {}, t10.fetch);
        }
        from(e10) {
          return new sO(this.url, this.headers, e10, this.fetch);
        }
        async createBucket(e10) {
          return super.createBucket.call(this, e10);
        }
        async getBucket(e10) {
          return super.getBucket.call(this, e10);
        }
        async listBuckets(e10 = {}) {
          return super.listBuckets.call(this, e10);
        }
        async deleteBucket(e10) {
          return super.deleteBucket.call(this, e10);
        }
      }, sO = class extends sR {
        constructor(e10, t10, r10, n10) {
          super(e10, t10, n10), this.vectorBucketName = r10;
        }
        async createIndex(e10) {
          return super.createIndex.call(this, n9(n9({}, e10), {}, { vectorBucketName: this.vectorBucketName }));
        }
        async listIndexes(e10 = {}) {
          return super.listIndexes.call(this, n9(n9({}, e10), {}, { vectorBucketName: this.vectorBucketName }));
        }
        async getIndex(e10) {
          return super.getIndex.call(this, this.vectorBucketName, e10);
        }
        async deleteIndex(e10) {
          return super.deleteIndex.call(this, this.vectorBucketName, e10);
        }
        index(e10) {
          return new sC(this.url, this.headers, this.vectorBucketName, e10, this.fetch);
        }
      }, sC = class extends sP {
        constructor(e10, t10, r10, n10, s10) {
          super(e10, t10, s10), this.vectorBucketName = r10, this.indexName = n10;
        }
        async putVectors(e10) {
          return super.putVectors.call(this, n9(n9({}, e10), {}, { vectorBucketName: this.vectorBucketName, indexName: this.indexName }));
        }
        async getVectors(e10) {
          return super.getVectors.call(this, n9(n9({}, e10), {}, { vectorBucketName: this.vectorBucketName, indexName: this.indexName }));
        }
        async listVectors(e10 = {}) {
          return super.listVectors.call(this, n9(n9({}, e10), {}, { vectorBucketName: this.vectorBucketName, indexName: this.indexName }));
        }
        async queryVectors(e10) {
          return super.queryVectors.call(this, n9(n9({}, e10), {}, { vectorBucketName: this.vectorBucketName, indexName: this.indexName }));
        }
        async deleteVectors(e10) {
          return super.deleteVectors.call(this, n9(n9({}, e10), {}, { vectorBucketName: this.vectorBucketName, indexName: this.indexName }));
        }
      }, sI = class extends sk {
        constructor(e10, t10 = {}, r10, n10) {
          super(e10, t10, r10, n10);
        }
        from(e10) {
          return new sS(this.url, this.headers, e10, this.fetch);
        }
        get vectors() {
          return new sA(this.url + "/vector", { headers: this.headers, fetch: this.fetch });
        }
        get analytics() {
          return new sT(this.url + "/iceberg", this.headers, this.fetch);
        }
      };
      function sN(e10, t10) {
        var r10 = {};
        for (var n10 in e10) Object.prototype.hasOwnProperty.call(e10, n10) && 0 > t10.indexOf(n10) && (r10[n10] = e10[n10]);
        if (null != e10 && "function" == typeof Object.getOwnPropertySymbols) for (var s10 = 0, n10 = Object.getOwnPropertySymbols(e10); s10 < n10.length; s10++) 0 > t10.indexOf(n10[s10]) && Object.prototype.propertyIsEnumerable.call(e10, n10[s10]) && (r10[n10[s10]] = e10[n10[s10]]);
        return r10;
      }
      "function" == typeof SuppressedError && SuppressedError;
      let sj = "2.119.0", s$ = { "X-Client-Info": `gotrue-js/${sj}` }, sL = "X-Supabase-Api-Version", sD = { "2024-01-01": { timestamp: Date.parse("2024-01-01T00:00:00.0Z"), name: "2024-01-01" } }, sU = /^([a-z0-9_-]{4})*($|[a-z0-9_-]{3}$|[a-z0-9_-]{2}$)$/i, sM = "sb_flow_id";
      class sq extends Error {
        constructor(e10, t10, r10) {
          super(e10), this.__isAuthError = true, this.name = "AuthError", this.status = t10, this.code = r10;
        }
        toJSON() {
          return { name: this.name, message: this.message, status: this.status, code: this.code };
        }
      }
      function sB(e10) {
        return "object" == typeof e10 && null !== e10 && "__isAuthError" in e10;
      }
      class sF extends sq {
        constructor(e10, t10, r10) {
          super(e10, t10, r10), this.name = "AuthApiError", this.status = t10, this.code = r10;
        }
      }
      function sH(e10) {
        return sB(e10) && "AuthApiError" === e10.name;
      }
      class sG extends sq {
        constructor(e10, t10) {
          super(e10), this.name = "AuthUnknownError", this.originalError = t10;
        }
      }
      class sW extends sq {
        constructor(e10, t10, r10, n10) {
          super(e10, r10, n10), this.name = t10, this.status = r10;
        }
      }
      class sV extends sW {
        constructor() {
          super("Auth session missing!", "AuthSessionMissingError", 400, void 0);
        }
      }
      function sz(e10) {
        return sB(e10) && "AuthSessionMissingError" === e10.name;
      }
      class sK extends sW {
        constructor() {
          super("Auth session or user missing", "AuthInvalidTokenResponseError", 500, void 0);
        }
      }
      class sJ extends sW {
        constructor(e10) {
          super(e10, "AuthInvalidCredentialsError", 400, void 0);
        }
      }
      class sX extends sW {
        constructor(e10, t10 = null) {
          super(e10, "AuthImplicitGrantRedirectError", 500, void 0), this.details = null, this.details = t10;
        }
        toJSON() {
          return Object.assign(Object.assign({}, super.toJSON()), { details: this.details });
        }
      }
      class sY extends sW {
        constructor() {
          super("PKCE code verifier not found in storage. This can happen if the auth flow was initiated in a different browser or device, or if the storage was cleared. For SSR frameworks (Next.js, SvelteKit, etc.), use @supabase/ssr on both the server and client to store the code verifier in cookies.", "AuthPKCECodeVerifierMissingError", 400, "pkce_code_verifier_not_found");
        }
      }
      class sQ extends sW {
        constructor(e10, t10) {
          super(e10, "AuthRetryableFetchError", t10, void 0);
        }
      }
      function sZ(e10) {
        return sB(e10) && "AuthRetryableFetchError" === e10.name;
      }
      class s0 extends sW {
        constructor(e10 = "Refresh result discarded: session state changed mid-flight (e.g., concurrent signOut)") {
          super(e10, "AuthRefreshDiscardedError", 409, void 0);
        }
      }
      function s1(e10) {
        return sB(e10) && "AuthRefreshDiscardedError" === e10.name;
      }
      class s2 extends sW {
        constructor(e10, t10, r10) {
          super(e10, "AuthWeakPasswordError", t10, "weak_password"), this.reasons = r10;
        }
        toJSON() {
          return Object.assign(Object.assign({}, super.toJSON()), { reasons: this.reasons });
        }
      }
      class s3 extends sW {
        constructor(e10) {
          super(e10, "AuthInvalidJwtError", 400, "invalid_jwt");
        }
      }
      let s4 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_".split(""), s5 = " 	\n\r=".split(""), s6 = (() => {
        let e10 = Array(128);
        for (let t10 = 0; t10 < e10.length; t10 += 1) e10[t10] = -1;
        for (let t10 = 0; t10 < s5.length; t10 += 1) e10[s5[t10].charCodeAt(0)] = -2;
        for (let t10 = 0; t10 < s4.length; t10 += 1) e10[s4[t10].charCodeAt(0)] = t10;
        return e10;
      })();
      function s8(e10, t10, r10) {
        if (null !== e10) for (t10.queue = t10.queue << 8 | e10, t10.queuedBits += 8; t10.queuedBits >= 6; ) r10(s4[t10.queue >> t10.queuedBits - 6 & 63]), t10.queuedBits -= 6;
        else if (t10.queuedBits > 0) for (t10.queue = t10.queue << 6 - t10.queuedBits, t10.queuedBits = 6; t10.queuedBits >= 6; ) r10(s4[t10.queue >> t10.queuedBits - 6 & 63]), t10.queuedBits -= 6;
      }
      function s9(e10, t10, r10) {
        let n10 = s6[e10];
        if (n10 > -1) for (t10.queue = t10.queue << 6 | n10, t10.queuedBits += 6; t10.queuedBits >= 8; ) r10(t10.queue >> t10.queuedBits - 8 & 255), t10.queuedBits -= 8;
        else if (-2 === n10) return;
        else throw Error(`Invalid Base64-URL character "${String.fromCharCode(e10)}"`);
      }
      function s7(e10) {
        let t10 = [], r10 = (e11) => {
          t10.push(String.fromCodePoint(e11));
        }, n10 = { utf8seq: 0, codepoint: 0 }, s10 = { queue: 0, queuedBits: 0 }, i10 = (e11) => {
          !(function(e12, t11, r11) {
            if (0 === t11.utf8seq) {
              if (e12 <= 127) return r11(e12);
              for (let r12 = 1; r12 < 6; r12 += 1) if ((e12 >> 7 - r12 & 1) == 0) {
                t11.utf8seq = r12;
                break;
              }
              if (2 === t11.utf8seq) t11.codepoint = 31 & e12;
              else if (3 === t11.utf8seq) t11.codepoint = 15 & e12;
              else if (4 === t11.utf8seq) t11.codepoint = 7 & e12;
              else throw Error("Invalid UTF-8 sequence");
              t11.utf8seq -= 1;
            } else if (t11.utf8seq > 0) {
              if (e12 <= 127) throw Error("Invalid UTF-8 sequence");
              t11.codepoint = t11.codepoint << 6 | 63 & e12, t11.utf8seq -= 1, 0 === t11.utf8seq && r11(t11.codepoint);
            }
          })(e11, n10, r10);
        };
        for (let t11 = 0; t11 < e10.length; t11 += 1) s9(e10.charCodeAt(t11), s10, i10);
        return t10.join("");
      }
      function ie(e10) {
        let t10 = [], r10 = { queue: 0, queuedBits: 0 }, n10 = (e11) => {
          t10.push(e11);
        };
        for (let t11 = 0; t11 < e10.length; t11 += 1) s9(e10.charCodeAt(t11), r10, n10);
        return new Uint8Array(t10);
      }
      function it(e10) {
        let t10 = [], r10 = { queue: 0, queuedBits: 0 }, n10 = (e11) => {
          t10.push(e11);
        };
        return e10.forEach((e11) => s8(e11, r10, n10)), s8(null, r10, n10), t10.join("");
      }
      function ir(e10) {
        return Math.round(Date.now() / 1e3) + e10;
      }
      let is = (e10) => e10 ? (...t10) => e10(...t10) : (...e11) => fetch(...e11), ii = async (e10, t10, r10) => {
        await e10.setItem(t10, JSON.stringify(r10));
      }, ia = async (e10, t10) => {
        let r10 = await e10.getItem(t10);
        if (!r10) return null;
        try {
          return JSON.parse(r10);
        } catch (e11) {
          return null;
        }
      }, io = async (e10, t10) => {
        await e10.removeItem(t10);
      };
      class il {
        constructor() {
          this.promise = new il.promiseConstructor((e10, t10) => {
            this.resolve = e10, this.reject = t10;
          });
        }
      }
      function ic(e10) {
        let t10 = e10.split(".");
        if (3 !== t10.length) throw new s3("Invalid JWT structure");
        for (let e11 = 0; e11 < t10.length; e11++) if (!sU.test(t10[e11])) throw new s3("JWT not in base64url format");
        return { header: JSON.parse(s7(t10[0])), payload: JSON.parse(s7(t10[1])), signature: ie(t10[2]), raw: { header: t10[0], payload: t10[1] } };
      }
      async function iu(e10) {
        return await new Promise((t10) => {
          setTimeout(() => t10(null), e10);
        });
      }
      function ih(e10) {
        return ("0" + e10.toString(16)).substr(-2);
      }
      async function id(e10) {
        let t10 = new TextEncoder().encode(e10);
        return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", t10))).map((e11) => String.fromCharCode(e11)).join("");
      }
      async function ip(e10) {
        return "u" > typeof crypto && void 0 !== crypto.subtle && "u" > typeof TextEncoder ? btoa(await id(e10)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : (console.warn("WebCrypto API is not supported. Code challenge method will default to use plain instead of sha256."), e10);
      }
      il.promiseConstructor = Promise;
      let ig = /^[a-zA-Z0-9_-]{8,64}$/;
      function im(e10) {
        return "string" == typeof e10 && ig.test(e10) ? e10 : null;
      }
      let iy = (e10, t10) => `${e10}-flow-${t10}-code-verifier`, ib = (e10) => `${e10}-flows-code-verifier`;
      async function iv(e10, t10) {
        let r10 = await ia(e10, ib(t10));
        return Array.isArray(r10) ? r10.filter((e11) => null !== im(e11)) : [];
      }
      async function iw(e10, t10, r10, n10, s10) {
        await ii(e10, iy(t10, r10), n10);
        let i10 = (await iv(e10, t10)).filter((e11) => e11 !== r10);
        for (i10.push(r10); i10.length > 5; ) {
          let r11 = i10.shift();
          await io(e10, iy(t10, r11)), null == s10 || s10(r11);
        }
        await ii(e10, ib(t10), i10), await ii(e10, `${t10}-code-verifier`, n10);
      }
      async function i_(e10, t10, r10) {
        if (r10) {
          let n11 = await ia(e10, iy(t10, r10));
          return { verifier: "string" == typeof n11 ? n11 : null, flowId: r10 };
        }
        let n10 = await ia(e10, `${t10}-code-verifier`);
        return { verifier: "string" == typeof n10 ? n10 : null, flowId: null };
      }
      async function iS(e10, t10, r10) {
        let n10 = `${t10}-code-verifier`;
        if (!r10) return void await io(e10, n10);
        let s10 = iy(t10, r10), i10 = await ia(e10, s10);
        await io(e10, s10);
        let a2 = await iv(e10, t10), o2 = a2.filter((e11) => e11 !== r10);
        o2.length !== a2.length && (o2.length > 0 ? await ii(e10, ib(t10), o2) : await io(e10, ib(t10))), null != i10 && i10 === await ia(e10, n10) && await io(e10, n10);
      }
      async function iE(e10, t10) {
        for (let r10 of await iv(e10, t10)) await io(e10, iy(t10, r10));
        await io(e10, ib(t10)), await io(e10, `${t10}-code-verifier`);
      }
      async function ik(e10, t10, r10 = false, n10) {
        let s10 = (function() {
          let e11 = new Uint32Array(56);
          if ("u" < typeof crypto) {
            let e12 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~", t11 = e12.length, r11 = "";
            for (let n11 = 0; n11 < 56; n11++) r11 += e12.charAt(Math.floor(Math.random() * t11));
            return r11;
          }
          return crypto.getRandomValues(e11), Array.from(e11, ih).join("");
        })(), i10 = s10;
        r10 && (i10 += "/recovery");
        let a2 = (function() {
          if ("u" > typeof crypto && "function" == typeof crypto.getRandomValues) {
            let e12 = new Uint8Array(16);
            return crypto.getRandomValues(e12), Array.from(e12, ih).join("");
          }
          let e11 = "";
          for (let t11 = 0; t11 < 32; t11++) e11 += Math.floor(16 * Math.random()).toString(16);
          return e11;
        })();
        await iw(e10, t10, a2, i10, n10);
        let o2 = await ip(s10), l2 = s10 === o2 ? "plain" : "s256";
        return [o2, l2, a2];
      }
      let iT = /^2[0-9]{3}-(0[1-9]|1[0-2])-(0[1-9]|1[0-9]|2[0-9]|3[0-1])$/i, iR = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      function iP(e10) {
        if (!iR.test(e10)) throw Error("@supabase/auth-js: Expected parameter to be UUID but is not");
      }
      function ix(e10) {
        if (!e10.recoveryCodes) throw Error("@supabase/auth-js: the MFA recovery codes API is experimental and disabled by default. Enable it by passing `auth: { experimental: { recoveryCodes: true } }` to createClient (or to the GoTrueClient constructor).");
      }
      function iA() {
        return new Proxy({}, { get: (e10, t10) => {
          if ("__isUserNotAvailableProxy" === t10) return true;
          if ("symbol" == typeof t10) {
            let e11 = t10.toString();
            if ("Symbol(Symbol.toPrimitive)" === e11 || "Symbol(Symbol.toStringTag)" === e11 || "Symbol(util.inspect.custom)" === e11) return;
          }
          throw Error(`@supabase/auth-js: client was created with userStorage option and there was no user stored in the user storage. Accessing the "${t10}" property of the session object is not supported. Please use getUser() instead.`);
        }, set: (e10, t10) => {
          throw Error(`@supabase/auth-js: client was created with userStorage option and there was no user stored in the user storage. Setting the "${t10}" property of the session object is not supported. Please use getUser() to fetch a user object you can manipulate.`);
        }, deleteProperty: (e10, t10) => {
          throw Error(`@supabase/auth-js: client was created with userStorage option and there was no user stored in the user storage. Deleting the "${t10}" property of the session object is not supported. Please use getUser() to fetch a user object you can manipulate.`);
        } });
      }
      function iO(e10) {
        return JSON.parse(JSON.stringify(e10));
      }
      let iC = (e10) => {
        if ("object" == typeof e10 && null !== e10) {
          if ("string" == typeof e10.msg) return e10.msg;
          if ("string" == typeof e10.message) return e10.message;
          if ("string" == typeof e10.error_description) return e10.error_description;
          if ("string" == typeof e10.error) return e10.error;
        }
        return JSON.stringify(e10);
      }, iI = [500, 501, 502, 503, 504, 520, 521, 522, 523, 524, 525, 526, 527, 528, 529, 530];
      async function iN(e10) {
        var t10;
        let r10, n10;
        if (!("object" == typeof e10 && null !== e10 && "status" in e10 && "ok" in e10 && "json" in e10 && "function" == typeof e10.json)) throw new sQ(iC(e10), 0);
        try {
          r10 = await e10.json();
        } catch (t11) {
          if (iI.includes(e10.status)) throw new sQ(e10.statusText || `HTTP ${e10.status}`, e10.status);
          throw new sG(iC(t11), t11);
        }
        if (iI.includes(e10.status)) throw new sQ(iC(r10), e10.status);
        let s10 = (function(e11) {
          let t11 = e11.headers.get(sL);
          if (!t11 || !t11.match(iT)) return null;
          try {
            return /* @__PURE__ */ new Date(`${t11}T00:00:00.0Z`);
          } catch (e12) {
            return null;
          }
        })(e10);
        if (s10 && s10.getTime() >= sD["2024-01-01"].timestamp && "object" == typeof r10 && r10 && "string" == typeof r10.code ? n10 = r10.code : "object" == typeof r10 && r10 && "string" == typeof r10.error_code && (n10 = r10.error_code), n10) {
          if ("weak_password" === n10) throw new s2(iC(r10), e10.status, (null == (t10 = r10.weak_password) ? void 0 : t10.reasons) || []);
          else if ("session_not_found" === n10) throw new sV();
        } else if ("object" == typeof r10 && r10 && "object" == typeof r10.weak_password && r10.weak_password && Array.isArray(r10.weak_password.reasons) && r10.weak_password.reasons.length && r10.weak_password.reasons.reduce((e11, t11) => e11 && "string" == typeof t11, true)) throw new s2(iC(r10), e10.status, r10.weak_password.reasons);
        throw new sF(iC(r10), e10.status || 500, n10);
      }
      async function ij(e10, t10, r10, n10) {
        var s10;
        let i10 = Object.assign({}, null == n10 ? void 0 : n10.headers);
        i10[sL] || (i10[sL] = sD["2024-01-01"].name), (null == n10 ? void 0 : n10.jwt) && (i10.Authorization = `Bearer ${n10.jwt}`);
        let a2 = null != (s10 = null == n10 ? void 0 : n10.query) ? s10 : {};
        (null == n10 ? void 0 : n10.redirectTo) && (a2.redirect_to = n10.redirectTo);
        let o2 = Object.keys(a2).length ? "?" + new URLSearchParams(a2).toString() : "", l2 = await i$(e10, t10, r10 + o2, { headers: i10, noResolveJson: null == n10 ? void 0 : n10.noResolveJson }, {}, null == n10 ? void 0 : n10.body);
        return (null == n10 ? void 0 : n10.xform) ? null == n10 ? void 0 : n10.xform(l2) : { data: Object.assign({}, l2), error: null };
      }
      async function i$(e10, t10, r10, n10, s10, i10) {
        let a2, o2, l2 = (o2 = { method: t10, headers: (null == n10 ? void 0 : n10.headers) || {} }, "GET" === t10 ? o2 : (o2.headers = Object.assign({ "Content-Type": "application/json;charset=UTF-8" }, null == n10 ? void 0 : n10.headers), o2.body = JSON.stringify(i10), Object.assign(Object.assign({}, o2), s10)));
        try {
          a2 = await e10(r10, Object.assign({}, l2));
        } catch (e11) {
          throw new sQ(iC(e11), 0);
        }
        if (a2.ok || await iN(a2), null == n10 ? void 0 : n10.noResolveJson) return a2;
        try {
          return await a2.json();
        } catch (e11) {
          await iN(e11);
        }
      }
      function iL(e10) {
        var t10, r10;
        let n10 = null;
        return (r10 = e10).access_token && r10.refresh_token && r10.expires_in && (n10 = Object.assign({}, e10), e10.expires_at || (n10.expires_at = ir(e10.expires_in))), { data: { session: n10, user: null != (t10 = e10.user) ? t10 : "string" == typeof (null == e10 ? void 0 : e10.id) ? e10 : null }, error: null };
      }
      function iD(e10) {
        let t10 = iL(e10);
        return !t10.error && e10.weak_password && "object" == typeof e10.weak_password && Array.isArray(e10.weak_password.reasons) && e10.weak_password.reasons.length && e10.weak_password.message && "string" == typeof e10.weak_password.message && e10.weak_password.reasons.reduce((e11, t11) => e11 && "string" == typeof t11, true) && (t10.data.weak_password = e10.weak_password), t10;
      }
      function iU(e10) {
        var t10;
        return { data: { user: null != (t10 = e10.user) ? t10 : e10 }, error: null };
      }
      function iM(e10) {
        return { data: e10, error: null };
      }
      function iq(e10) {
        let { action_link: t10, email_otp: r10, hashed_token: n10, redirect_to: s10, verification_type: i10 } = e10;
        return { data: { properties: { action_link: t10, email_otp: r10, hashed_token: n10, redirect_to: s10, verification_type: i10 }, user: Object.assign({}, sN(e10, ["action_link", "email_otp", "hashed_token", "redirect_to", "verification_type"])) }, error: null };
      }
      function iB(e10) {
        return e10;
      }
      let iF = ["global", "local", "others"];
      class iH {
        constructor({ url: e10 = "", headers: t10 = {}, fetch: r10, experimental: n10 }) {
          this.url = e10, this.headers = t10, this.fetch = is(r10), this.experimental = null != n10 ? n10 : {}, this.mfa = { listFactors: this._listFactors.bind(this), deleteFactor: this._deleteFactor.bind(this) }, this.oauth = { listClients: this._listOAuthClients.bind(this), createClient: this._createOAuthClient.bind(this), getClient: this._getOAuthClient.bind(this), updateClient: this._updateOAuthClient.bind(this), deleteClient: this._deleteOAuthClient.bind(this), regenerateClientSecret: this._regenerateOAuthClientSecret.bind(this) }, this.customProviders = { listProviders: this._listCustomProviders.bind(this), createProvider: this._createCustomProvider.bind(this), getProvider: this._getCustomProvider.bind(this), updateProvider: this._updateCustomProvider.bind(this), deleteProvider: this._deleteCustomProvider.bind(this) }, this.passkey = { listPasskeys: this._adminListPasskeys.bind(this), deletePasskey: this._adminDeletePasskey.bind(this) };
        }
        async signOut(e10, t10 = iF[0]) {
          if (0 > iF.indexOf(t10)) throw Error(`@supabase/auth-js: Parameter scope must be one of ${iF.join(", ")}`);
          try {
            return await ij(this.fetch, "POST", `${this.url}/logout?scope=${t10}`, { headers: this.headers, jwt: e10, noResolveJson: true }), { data: null, error: null };
          } catch (e11) {
            if (sB(e11)) return { data: null, error: e11 };
            throw e11;
          }
        }
        async inviteUserByEmail(e10, t10 = {}) {
          try {
            return await ij(this.fetch, "POST", `${this.url}/invite`, { body: { email: e10, data: t10.data }, headers: this.headers, redirectTo: t10.redirectTo, xform: iU });
          } catch (e11) {
            if (sB(e11)) return { data: { user: null }, error: e11 };
            throw e11;
          }
        }
        async generateLink(e10) {
          try {
            let { options: t10 } = e10, r10 = sN(e10, ["options"]), n10 = Object.assign(Object.assign({}, r10), t10);
            return "newEmail" in r10 && (n10.new_email = null == r10 ? void 0 : r10.newEmail, delete n10.newEmail), await ij(this.fetch, "POST", `${this.url}/admin/generate_link`, { body: n10, headers: this.headers, xform: iq, redirectTo: null == t10 ? void 0 : t10.redirectTo });
          } catch (e11) {
            if (sB(e11)) return { data: { properties: null, user: null }, error: e11 };
            throw e11;
          }
        }
        async createUser(e10) {
          try {
            return await ij(this.fetch, "POST", `${this.url}/admin/users`, { body: e10, headers: this.headers, xform: iU });
          } catch (e11) {
            if (sB(e11)) return { data: { user: null }, error: e11 };
            throw e11;
          }
        }
        async listUsers(e10) {
          var t10, r10, n10, s10, i10, a2, o2;
          try {
            let l2 = { nextPage: null, lastPage: 0, total: 0 }, c2 = await ij(this.fetch, "GET", `${this.url}/admin/users`, { headers: this.headers, noResolveJson: true, query: { page: null != (r10 = null == (t10 = null == e10 ? void 0 : e10.page) ? void 0 : t10.toString()) ? r10 : "", per_page: null != (s10 = null == (n10 = null == e10 ? void 0 : e10.perPage) ? void 0 : n10.toString()) ? s10 : "" }, xform: iB });
            if (c2.error) throw c2.error;
            let u2 = await c2.json(), h2 = null != (i10 = c2.headers.get("x-total-count")) ? i10 : 0, d2 = null != (o2 = null == (a2 = c2.headers.get("link")) ? void 0 : a2.split(",")) ? o2 : [];
            return d2.length > 0 && (d2.forEach((e11) => {
              let t11 = parseInt(e11.split(";")[0].split("=")[1].substring(0, 1)), r11 = JSON.parse(e11.split(";")[1].split("=")[1]);
              l2[`${r11}Page`] = t11;
            }), l2.total = parseInt(h2)), { data: Object.assign(Object.assign({}, u2), l2), error: null };
          } catch (e11) {
            if (sB(e11)) return { data: { users: [] }, error: e11 };
            throw e11;
          }
        }
        async getUserById(e10) {
          iP(e10);
          try {
            return await ij(this.fetch, "GET", `${this.url}/admin/users/${e10}`, { headers: this.headers, xform: iU });
          } catch (e11) {
            if (sB(e11)) return { data: { user: null }, error: e11 };
            throw e11;
          }
        }
        async updateUserById(e10, t10) {
          iP(e10);
          try {
            return await ij(this.fetch, "PUT", `${this.url}/admin/users/${e10}`, { body: t10, headers: this.headers, xform: iU });
          } catch (e11) {
            if (sB(e11)) return { data: { user: null }, error: e11 };
            throw e11;
          }
        }
        async deleteUser(e10, t10 = false) {
          iP(e10);
          try {
            let { data: r10, error: n10 } = await this.getUserById(e10);
            if (n10) return { data: { user: null }, error: n10 };
            return await ij(this.fetch, "DELETE", `${this.url}/admin/users/${e10}`, { headers: this.headers, body: { should_soft_delete: t10 }, noResolveJson: true }), { data: r10, error: null };
          } catch (e11) {
            if (sB(e11)) return { data: { user: null }, error: e11 };
            throw e11;
          }
        }
        async _listFactors(e10) {
          iP(e10.userId);
          try {
            let { data: t10, error: r10 } = await ij(this.fetch, "GET", `${this.url}/admin/users/${e10.userId}/factors`, { headers: this.headers, xform: (e11) => ({ data: { factors: e11 }, error: null }) });
            return { data: t10, error: r10 };
          } catch (e11) {
            if (sB(e11)) return { data: null, error: e11 };
            throw e11;
          }
        }
        async _deleteFactor(e10) {
          iP(e10.userId), iP(e10.id);
          try {
            return { data: await ij(this.fetch, "DELETE", `${this.url}/admin/users/${e10.userId}/factors/${e10.id}`, { headers: this.headers }), error: null };
          } catch (e11) {
            if (sB(e11)) return { data: null, error: e11 };
            throw e11;
          }
        }
        async _listOAuthClients(e10) {
          var t10, r10, n10, s10, i10, a2, o2;
          try {
            let l2 = { nextPage: null, lastPage: 0, total: 0 }, c2 = await ij(this.fetch, "GET", `${this.url}/admin/oauth/clients`, { headers: this.headers, noResolveJson: true, query: { page: null != (r10 = null == (t10 = null == e10 ? void 0 : e10.page) ? void 0 : t10.toString()) ? r10 : "", per_page: null != (s10 = null == (n10 = null == e10 ? void 0 : e10.perPage) ? void 0 : n10.toString()) ? s10 : "" }, xform: iB });
            if (c2.error) throw c2.error;
            let u2 = await c2.json(), h2 = null != (i10 = c2.headers.get("x-total-count")) ? i10 : 0, d2 = null != (o2 = null == (a2 = c2.headers.get("link")) ? void 0 : a2.split(",")) ? o2 : [];
            return d2.length > 0 && (d2.forEach((e11) => {
              let t11 = parseInt(e11.split(";")[0].split("=")[1].substring(0, 1)), r11 = JSON.parse(e11.split(";")[1].split("=")[1]);
              l2[`${r11}Page`] = t11;
            }), l2.total = parseInt(h2)), { data: Object.assign(Object.assign({}, u2), l2), error: null };
          } catch (e11) {
            if (sB(e11)) return { data: { clients: [] }, error: e11 };
            throw e11;
          }
        }
        async _createOAuthClient(e10) {
          try {
            return await ij(this.fetch, "POST", `${this.url}/admin/oauth/clients`, { body: e10, headers: this.headers, xform: (e11) => ({ data: e11, error: null }) });
          } catch (e11) {
            if (sB(e11)) return { data: null, error: e11 };
            throw e11;
          }
        }
        async _getOAuthClient(e10) {
          try {
            return await ij(this.fetch, "GET", `${this.url}/admin/oauth/clients/${e10}`, { headers: this.headers, xform: (e11) => ({ data: e11, error: null }) });
          } catch (e11) {
            if (sB(e11)) return { data: null, error: e11 };
            throw e11;
          }
        }
        async _updateOAuthClient(e10, t10) {
          try {
            return await ij(this.fetch, "PUT", `${this.url}/admin/oauth/clients/${e10}`, { body: t10, headers: this.headers, xform: (e11) => ({ data: e11, error: null }) });
          } catch (e11) {
            if (sB(e11)) return { data: null, error: e11 };
            throw e11;
          }
        }
        async _deleteOAuthClient(e10) {
          try {
            return await ij(this.fetch, "DELETE", `${this.url}/admin/oauth/clients/${e10}`, { headers: this.headers, noResolveJson: true }), { data: null, error: null };
          } catch (e11) {
            if (sB(e11)) return { data: null, error: e11 };
            throw e11;
          }
        }
        async _regenerateOAuthClientSecret(e10) {
          try {
            return await ij(this.fetch, "POST", `${this.url}/admin/oauth/clients/${e10}/regenerate_secret`, { headers: this.headers, xform: (e11) => ({ data: e11, error: null }) });
          } catch (e11) {
            if (sB(e11)) return { data: null, error: e11 };
            throw e11;
          }
        }
        async _listCustomProviders(e10) {
          try {
            let t10 = {};
            return (null == e10 ? void 0 : e10.type) && (t10.type = e10.type), await ij(this.fetch, "GET", `${this.url}/admin/custom-providers`, { headers: this.headers, query: t10, xform: (e11) => {
              var t11;
              return { data: { providers: null != (t11 = null == e11 ? void 0 : e11.providers) ? t11 : [] }, error: null };
            } });
          } catch (e11) {
            if (sB(e11)) return { data: { providers: [] }, error: e11 };
            throw e11;
          }
        }
        async _createCustomProvider(e10) {
          try {
            return await ij(this.fetch, "POST", `${this.url}/admin/custom-providers`, { body: e10, headers: this.headers, xform: (e11) => ({ data: e11, error: null }) });
          } catch (e11) {
            if (sB(e11)) return { data: null, error: e11 };
            throw e11;
          }
        }
        async _getCustomProvider(e10) {
          try {
            return await ij(this.fetch, "GET", `${this.url}/admin/custom-providers/${e10}`, { headers: this.headers, xform: (e11) => ({ data: e11, error: null }) });
          } catch (e11) {
            if (sB(e11)) return { data: null, error: e11 };
            throw e11;
          }
        }
        async _updateCustomProvider(e10, t10) {
          try {
            return await ij(this.fetch, "PUT", `${this.url}/admin/custom-providers/${e10}`, { body: t10, headers: this.headers, xform: (e11) => ({ data: e11, error: null }) });
          } catch (e11) {
            if (sB(e11)) return { data: null, error: e11 };
            throw e11;
          }
        }
        async _deleteCustomProvider(e10) {
          try {
            return await ij(this.fetch, "DELETE", `${this.url}/admin/custom-providers/${e10}`, { headers: this.headers, noResolveJson: true }), { data: null, error: null };
          } catch (e11) {
            if (sB(e11)) return { data: null, error: e11 };
            throw e11;
          }
        }
        async _adminListPasskeys(e10) {
          iP(e10.userId);
          try {
            return await ij(this.fetch, "GET", `${this.url}/admin/users/${e10.userId}/passkeys`, { headers: this.headers, xform: (e11) => ({ data: e11, error: null }) });
          } catch (e11) {
            if (sB(e11)) return { data: null, error: e11 };
            throw e11;
          }
        }
        async _adminDeletePasskey(e10) {
          iP(e10.userId), iP(e10.passkeyId);
          try {
            return await ij(this.fetch, "DELETE", `${this.url}/admin/users/${e10.userId}/passkeys/${e10.passkeyId}`, { headers: this.headers, noResolveJson: true }), { data: null, error: null };
          } catch (e11) {
            if (sB(e11)) return { data: null, error: e11 };
            throw e11;
          }
        }
      }
      function iG(e10 = {}) {
        return { getItem: (t10) => e10[t10] || null, setItem: (t10, r10) => {
          e10[t10] = r10;
        }, removeItem: (t10) => {
          delete e10[t10];
        } };
      }
      class iW extends Error {
        constructor(e10) {
          super(e10), this.isAcquireTimeout = true;
        }
      }
      function iV(e10) {
        if (!/^0x[a-fA-F0-9]{40}$/.test(e10)) throw Error(`@supabase/auth-js: Address "${e10}" is invalid.`);
        return e10.toLowerCase();
      }
      class iz extends Error {
        constructor({ message: e10, code: t10, cause: r10, name: n10 }) {
          var s10;
          super(e10, { cause: r10 }), this.__isWebAuthnError = true, this.name = null != (s10 = null != n10 ? n10 : r10 instanceof Error ? r10.name : void 0) ? s10 : "Unknown Error", this.code = t10;
        }
        toJSON() {
          return { name: this.name, message: this.message, code: this.code };
        }
      }
      class iK extends iz {
        constructor(e10, t10) {
          super({ code: "ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY", cause: t10, message: e10 }), this.name = "WebAuthnUnknownError", this.originalError = t10;
        }
      }
      let iJ = new class {
        createNewAbortSignal() {
          if (this.controller) {
            let e11 = Error("Cancelling existing WebAuthn API call for new one");
            e11.name = "AbortError", this.controller.abort(e11);
          }
          let e10 = new AbortController();
          return this.controller = e10, e10.signal;
        }
        cancelCeremony() {
          if (this.controller) {
            let e10 = Error("Manually cancelling existing WebAuthn API call");
            e10.name = "AbortError", this.controller.abort(e10), this.controller = void 0;
          }
        }
      }();
      function iX(e10) {
        if (!e10) throw Error("Credential creation options are required");
        if ("u" > typeof PublicKeyCredential && "parseCreationOptionsFromJSON" in PublicKeyCredential && "function" == typeof PublicKeyCredential.parseCreationOptionsFromJSON) return PublicKeyCredential.parseCreationOptionsFromJSON(e10);
        let { challenge: t10, user: r10, excludeCredentials: n10 } = e10, s10 = sN(e10, ["challenge", "user", "excludeCredentials"]), i10 = ie(t10).buffer, a2 = Object.assign(Object.assign({}, r10), { id: ie(r10.id).buffer }), o2 = Object.assign(Object.assign({}, s10), { challenge: i10, user: a2 });
        if (n10 && n10.length > 0) {
          o2.excludeCredentials = Array(n10.length);
          for (let e11 = 0; e11 < n10.length; e11++) {
            let t11 = n10[e11];
            o2.excludeCredentials[e11] = Object.assign(Object.assign({}, t11), { id: ie(t11.id).buffer, type: t11.type || "public-key", transports: t11.transports });
          }
        }
        return o2;
      }
      function iY(e10) {
        if (!e10) throw Error("Credential request options are required");
        if ("u" > typeof PublicKeyCredential && "parseRequestOptionsFromJSON" in PublicKeyCredential && "function" == typeof PublicKeyCredential.parseRequestOptionsFromJSON) return PublicKeyCredential.parseRequestOptionsFromJSON(e10);
        let { challenge: t10, allowCredentials: r10 } = e10, n10 = sN(e10, ["challenge", "allowCredentials"]), s10 = ie(t10).buffer, i10 = Object.assign(Object.assign({}, n10), { challenge: s10 });
        if (r10 && r10.length > 0) {
          i10.allowCredentials = Array(r10.length);
          for (let e11 = 0; e11 < r10.length; e11++) {
            let t11 = r10[e11];
            i10.allowCredentials[e11] = Object.assign(Object.assign({}, t11), { id: ie(t11.id).buffer, type: t11.type || "public-key", transports: t11.transports });
          }
        }
        return i10;
      }
      function iQ(e10) {
        var t10;
        return "toJSON" in e10 && "function" == typeof e10.toJSON ? e10.toJSON() : { id: e10.id, rawId: e10.id, response: { attestationObject: it(new Uint8Array(e10.response.attestationObject)), clientDataJSON: it(new Uint8Array(e10.response.clientDataJSON)) }, type: "public-key", clientExtensionResults: e10.getClientExtensionResults(), authenticatorAttachment: null != (t10 = e10.authenticatorAttachment) ? t10 : void 0 };
      }
      function iZ(e10) {
        var t10;
        if ("toJSON" in e10 && "function" == typeof e10.toJSON) return e10.toJSON();
        let r10 = e10.getClientExtensionResults(), n10 = e10.response;
        return { id: e10.id, rawId: e10.id, response: { authenticatorData: it(new Uint8Array(n10.authenticatorData)), clientDataJSON: it(new Uint8Array(n10.clientDataJSON)), signature: it(new Uint8Array(n10.signature)), userHandle: n10.userHandle ? it(new Uint8Array(n10.userHandle)) : void 0 }, type: "public-key", clientExtensionResults: r10, authenticatorAttachment: null != (t10 = e10.authenticatorAttachment) ? t10 : void 0 };
      }
      function i0(e10) {
        return "localhost" === e10 || /^([a-z0-9]+(-[a-z0-9]+)*\.)+[a-z]{2,}$/i.test(e10);
      }
      async function i1(e10) {
        try {
          let t10 = await navigator.credentials.create(e10);
          if (!t10) return { data: null, error: new iK("Empty credential response", t10) };
          if (!(t10 instanceof PublicKeyCredential)) return { data: null, error: new iK("Browser returned unexpected credential type", t10) };
          return { data: t10, error: null };
        } catch (t10) {
          return { data: null, error: (function({ error: e11, options: t11 }) {
            var r10, n10, s10;
            let { publicKey: i10 } = t11;
            if (!i10) throw Error("options was missing required publicKey property");
            if ("AbortError" === e11.name) {
              if (t11.signal instanceof AbortSignal) return new iz({ message: "Registration ceremony was sent an abort signal", code: "ERROR_CEREMONY_ABORTED", cause: e11 });
            } else if ("ConstraintError" === e11.name) {
              if ((null == (r10 = i10.authenticatorSelection) ? void 0 : r10.requireResidentKey) === true) return new iz({ message: "Discoverable credentials were required but no available authenticator supported it", code: "ERROR_AUTHENTICATOR_MISSING_DISCOVERABLE_CREDENTIAL_SUPPORT", cause: e11 });
              else if ("conditional" === t11.mediation && (null == (n10 = i10.authenticatorSelection) ? void 0 : n10.userVerification) === "required") return new iz({ message: "User verification was required during automatic registration but it could not be performed", code: "ERROR_AUTO_REGISTER_USER_VERIFICATION_FAILURE", cause: e11 });
              else if ((null == (s10 = i10.authenticatorSelection) ? void 0 : s10.userVerification) === "required") return new iz({ message: "User verification was required but no available authenticator supported it", code: "ERROR_AUTHENTICATOR_MISSING_USER_VERIFICATION_SUPPORT", cause: e11 });
            } else if ("InvalidStateError" === e11.name) return new iz({ message: "The authenticator was previously registered", code: "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED", cause: e11 });
            else if ("NotAllowedError" === e11.name) return new iz({ message: e11.message, code: "ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY", cause: e11 });
            else if ("NotSupportedError" === e11.name) return new iz(0 === i10.pubKeyCredParams.filter((e12) => "public-key" === e12.type).length ? { message: 'No entry in pubKeyCredParams was of type "public-key"', code: "ERROR_MALFORMED_PUBKEYCREDPARAMS", cause: e11 } : { message: "No available authenticator supported any of the specified pubKeyCredParams algorithms", code: "ERROR_AUTHENTICATOR_NO_SUPPORTED_PUBKEYCREDPARAMS_ALG", cause: e11 });
            else if ("SecurityError" === e11.name) {
              let t12 = window.location.hostname;
              if (!i0(t12)) return new iz({ message: `${window.location.hostname} is an invalid domain`, code: "ERROR_INVALID_DOMAIN", cause: e11 });
              if (i10.rp.id !== t12) return new iz({ message: `The RP ID "${i10.rp.id}" is invalid for this domain`, code: "ERROR_INVALID_RP_ID", cause: e11 });
            } else if ("TypeError" === e11.name) {
              if (i10.user.id.byteLength < 1 || i10.user.id.byteLength > 64) return new iz({ message: "User ID was not between 1 and 64 characters", code: "ERROR_INVALID_USER_ID_LENGTH", cause: e11 });
            } else if ("UnknownError" === e11.name) return new iz({ message: "The authenticator was unable to process the specified options, or could not create a new credential", code: "ERROR_AUTHENTICATOR_GENERAL_ERROR", cause: e11 });
            return new iz({ message: "a Non-Webauthn related error has occurred", code: "ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY", cause: e11 });
          })({ error: t10, options: e10 }) };
        }
      }
      async function i2(e10) {
        try {
          let t10 = await navigator.credentials.get(e10);
          if (!t10) return { data: null, error: new iK("Empty credential response", t10) };
          if (!(t10 instanceof PublicKeyCredential)) return { data: null, error: new iK("Browser returned unexpected credential type", t10) };
          return { data: t10, error: null };
        } catch (t10) {
          return { data: null, error: (function({ error: e11, options: t11 }) {
            let { publicKey: r10 } = t11;
            if (!r10) throw Error("options was missing required publicKey property");
            if ("AbortError" === e11.name) {
              if (t11.signal instanceof AbortSignal) return new iz({ message: "Authentication ceremony was sent an abort signal", code: "ERROR_CEREMONY_ABORTED", cause: e11 });
            } else if ("NotAllowedError" === e11.name) return new iz({ message: e11.message, code: "ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY", cause: e11 });
            else if ("SecurityError" === e11.name) {
              let t12 = window.location.hostname;
              if (!i0(t12)) return new iz({ message: `${window.location.hostname} is an invalid domain`, code: "ERROR_INVALID_DOMAIN", cause: e11 });
              if (r10.rpId !== t12) return new iz({ message: `The RP ID "${r10.rpId}" is invalid for this domain`, code: "ERROR_INVALID_RP_ID", cause: e11 });
            } else if ("UnknownError" === e11.name) return new iz({ message: "The authenticator was unable to process the specified options, or could not create a new assertion signature", code: "ERROR_AUTHENTICATOR_GENERAL_ERROR", cause: e11 });
            return new iz({ message: "a Non-Webauthn related error has occurred", code: "ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY", cause: e11 });
          })({ error: t10, options: e10 }) };
        }
      }
      let i3 = { hints: ["security-key"], authenticatorSelection: { authenticatorAttachment: "cross-platform", requireResidentKey: false, userVerification: "preferred", residentKey: "discouraged" }, attestation: "direct" }, i4 = { userVerification: "preferred", hints: ["security-key"], attestation: "direct" };
      function i5(...e10) {
        let t10 = (e11) => null !== e11 && "object" == typeof e11 && !Array.isArray(e11), r10 = (e11) => e11 instanceof ArrayBuffer || ArrayBuffer.isView(e11), n10 = {};
        for (let s10 of e10) if (s10) for (let e11 in s10) {
          let i10 = s10[e11];
          if (void 0 !== i10) if (Array.isArray(i10)) n10[e11] = i10;
          else if (r10(i10)) n10[e11] = i10;
          else if (t10(i10)) {
            let r11 = n10[e11];
            t10(r11) ? n10[e11] = i5(r11, i10) : n10[e11] = i5(i10);
          } else n10[e11] = i10;
        }
        return n10;
      }
      class i6 {
        constructor(e10) {
          this.client = e10, this.enroll = this._enroll.bind(this), this.challenge = this._challenge.bind(this), this.verify = this._verify.bind(this), this.authenticate = this._authenticate.bind(this), this.register = this._register.bind(this);
        }
        async _enroll(e10) {
          return this.client.mfa.enroll(Object.assign(Object.assign({}, e10), { factorType: "webauthn" }));
        }
        async _challenge({ factorId: e10, webauthn: t10, friendlyName: r10, signal: n10 }, s10) {
          var i10, a2, o2, l2, c2;
          try {
            let { data: u2, error: h2 } = await this.client.mfa.challenge({ factorId: e10, webauthn: t10 });
            if (!u2) return { data: null, error: h2 };
            let d2 = null != n10 ? n10 : iJ.createNewAbortSignal();
            if ("create" === u2.webauthn.type) {
              let { user: e11 } = u2.webauthn.credential_options.publicKey;
              if (!e11.name) if (r10) e11.name = `${e11.id}:${r10}`;
              else {
                let t11 = (await this.client.getUser()).data.user, r11 = (null == (i10 = null == t11 ? void 0 : t11.user_metadata) ? void 0 : i10.name) || (null == t11 ? void 0 : t11.email) || (null == t11 ? void 0 : t11.id) || "User";
                e11.name = `${e11.id}:${r11}`;
              }
              e11.displayName || (e11.displayName = e11.name);
            }
            switch (u2.webauthn.type) {
              case "create": {
                let t11 = (a2 = u2.webauthn.credential_options.publicKey, o2 = null == s10 ? void 0 : s10.create, i5(i3, a2, o2 || {})), { data: r11, error: n11 } = await i1({ publicKey: t11, signal: d2 });
                if (r11) return { data: { factorId: e10, challengeId: u2.id, webauthn: { type: u2.webauthn.type, credential_response: r11 } }, error: null };
                return { data: null, error: n11 };
              }
              case "request": {
                let t11 = (l2 = u2.webauthn.credential_options.publicKey, c2 = null == s10 ? void 0 : s10.request, i5(i4, l2, c2 || {})), { data: r11, error: n11 } = await i2(Object.assign(Object.assign({}, u2.webauthn.credential_options), { publicKey: t11, signal: d2 }));
                if (r11) return { data: { factorId: e10, challengeId: u2.id, webauthn: { type: u2.webauthn.type, credential_response: r11 } }, error: null };
                return { data: null, error: n11 };
              }
            }
          } catch (e11) {
            if (sB(e11)) return { data: null, error: e11 };
            return { data: null, error: new sG("Unexpected error in challenge", e11) };
          }
        }
        async _verify({ challengeId: e10, factorId: t10, webauthn: r10 }) {
          return this.client.mfa.verify({ factorId: t10, challengeId: e10, webauthn: r10 });
        }
        async _authenticate({ factorId: e10, webauthn: { rpId: t10, rpOrigins: r10, signal: n10 } = {} }, s10) {
          if (!t10) return { data: null, error: new sq("rpId is required for WebAuthn authentication") };
          try {
            1;
            return { data: null, error: new sG("Browser does not support WebAuthn", null) };
          } catch (e11) {
            if (sB(e11)) return { data: null, error: e11 };
            return { data: null, error: new sG("Unexpected error in authenticate", e11) };
          }
        }
        async _register({ friendlyName: e10, webauthn: { rpId: t10, rpOrigins: r10, signal: n10 } = {} }, s10) {
          if (!t10) return { data: null, error: new sq("rpId is required for WebAuthn registration") };
          try {
            1;
            return { data: null, error: new sG("Browser does not support WebAuthn", null) };
          } catch (e11) {
            if (sB(e11)) return { data: null, error: e11 };
            return { data: null, error: new sG("Unexpected error in register", e11) };
          }
        }
      }
      if ("object" != typeof globalThis) try {
        Object.defineProperty(Object.prototype, "__magic__", { get: function() {
          return this;
        }, configurable: true }), __magic__.globalThis = __magic__, delete Object.prototype.__magic__;
      } catch (e10) {
        "u" > typeof self && (self.globalThis = self);
      }
      let i8 = { url: "http://localhost:9999", storageKey: "supabase.auth.token", autoRefreshToken: true, persistSession: true, detectSessionInUrl: true, headers: s$, flowType: "implicit", debug: false, hasCustomAuthorizationHeader: false, throwOnError: false, lockAcquireTimeout: 5e3, skipAutoInitialize: false, experimental: {} }, i9 = {}, i7 = false;
      class ae {
        get jwks() {
          var e10, t10;
          return null != (t10 = null == (e10 = i9[this.storageKey]) ? void 0 : e10.jwks) ? t10 : { keys: [] };
        }
        set jwks(e10) {
          i9[this.storageKey] = Object.assign(Object.assign({}, i9[this.storageKey]), { jwks: e10 });
        }
        get jwks_cached_at() {
          var e10, t10;
          return null != (t10 = null == (e10 = i9[this.storageKey]) ? void 0 : e10.cachedAt) ? t10 : Number.MIN_SAFE_INTEGER;
        }
        set jwks_cached_at(e10) {
          i9[this.storageKey] = Object.assign(Object.assign({}, i9[this.storageKey]), { cachedAt: e10 });
        }
        constructor(e10) {
          var t10, r10;
          this.userStorage = null, this.memoryStorage = null, this.stateChangeEmitters = /* @__PURE__ */ new Map(), this.autoRefreshTicker = null, this.autoRefreshTickTimeout = null, this.visibilityChangedCallback = null, this.refreshingDeferred = null, this.lastRefreshFailure = null, this._sessionRemovalEpoch = 0, this.initializePromise = null, this._pendingInitNotifications = null, this.detectSessionInUrl = true, this.hasCustomAuthorizationHeader = false, this.suppressGetSessionWarning = false, this.lock = null, this.lockAcquired = false, this.pendingInLock = [], this.broadcastChannel = null, this.logger = console.log;
          let n10 = Object.assign(Object.assign({}, i8), e10);
          this.storageKey = n10.storageKey, this.instanceID = null != (t10 = ae.nextInstanceID[this.storageKey]) ? t10 : 0, ae.nextInstanceID[this.storageKey] = this.instanceID + 1, this.logDebugMessages = !!n10.debug, "function" == typeof n10.debug && (this.logger = n10.debug), this.instanceID, this.persistSession = n10.persistSession, this.autoRefreshToken = n10.autoRefreshToken, this.experimental = null != (r10 = n10.experimental) ? r10 : {}, this.admin = new iH({ url: n10.url, headers: n10.headers, fetch: n10.fetch, experimental: this.experimental }), this.url = n10.url, this.headers = n10.headers, this.fetch = is(n10.fetch), this.detectSessionInUrl = n10.detectSessionInUrl, this.flowType = n10.flowType, this.hasCustomAuthorizationHeader = n10.hasCustomAuthorizationHeader, this.throwOnError = n10.throwOnError, this.lockAcquireTimeout = n10.lockAcquireTimeout, null != n10.lock && (this.lock = n10.lock, i7 || (i7 = true, console.warn(`${this._logPrefix()} The "lock" option is deprecated and will be removed in v3. The client now coordinates session refreshes without a lock, so most apps can drop the option. See https://github.com/supabase/supabase-js/blob/master/packages/core/auth-js/migrations/lockless-coordination.md`))), this.jwks || (this.jwks = { keys: [] }, this.jwks_cached_at = Number.MIN_SAFE_INTEGER), this.mfa = { verify: this._verify.bind(this), enroll: this._enroll.bind(this), unenroll: this._unenroll.bind(this), challenge: this._challenge.bind(this), listFactors: this._listFactors.bind(this), challengeAndVerify: this._challengeAndVerify.bind(this), getAuthenticatorAssuranceLevel: this._getAuthenticatorAssuranceLevel.bind(this), webauthn: new i6(this), recoveryCodes: { getStatus: this._getRecoveryCodesStatus.bind(this), generate: this._generateRecoveryCodes.bind(this), verify: this._verifyRecoveryCode.bind(this), regenerate: this._regenerateRecoveryCodes.bind(this), unenroll: this._unenrollRecoveryCodes.bind(this) } }, this.oauth = { getAuthorizationDetails: this._getAuthorizationDetails.bind(this), approveAuthorization: this._approveAuthorization.bind(this), denyAuthorization: this._denyAuthorization.bind(this), listGrants: this._listOAuthGrants.bind(this), revokeGrant: this._revokeOAuthGrant.bind(this) }, this.passkey = { startRegistration: this._startPasskeyRegistration.bind(this), verifyRegistration: this._verifyPasskeyRegistration.bind(this), startAuthentication: this._startPasskeyAuthentication.bind(this), verifyAuthentication: this._verifyPasskeyAuthentication.bind(this), list: this._listPasskeys.bind(this), update: this._updatePasskey.bind(this), delete: this._deletePasskey.bind(this) }, this.persistSession ? (n10.storage ? this.storage = n10.storage : (this.memoryStorage = {}, this.storage = iG(this.memoryStorage)), n10.userStorage && (this.userStorage = n10.userStorage)) : (this.memoryStorage = {}, this.storage = iG(this.memoryStorage)), n10.skipAutoInitialize || this.initialize().catch((e11) => {
            this._debug("#initialize()", "error", e11);
          });
        }
        isThrowOnErrorEnabled() {
          return this.throwOnError;
        }
        _returnResult(e10) {
          if (this.throwOnError && e10 && e10.error) throw e10.error;
          return e10;
        }
        _logPrefix() {
          return `GoTrueClient@${this.storageKey}:${this.instanceID} (${sj}) ${(/* @__PURE__ */ new Date()).toISOString()}`;
        }
        _debug(...e10) {
          return this.logDebugMessages && this.logger(this._logPrefix(), ...e10), this;
        }
        async initialize() {
          var e10;
          if (this.initializePromise) return await this.initializePromise;
          this._pendingInitNotifications = [], this.initializePromise = (async () => null != this.lock ? await this._acquireLock(this.lockAcquireTimeout, async () => await this._initialize()) : await this._initialize())();
          let t10 = await this.initializePromise, r10 = null != (e10 = this._pendingInitNotifications) ? e10 : [];
          for (let e11 of (this._pendingInitNotifications = null, r10)) await this._notifyAllSubscribers(e11.event, e11.session, e11.broadcast);
          return t10;
        }
        async _initialize() {
          try {
            return await this._recoverAndRefresh(), { error: null };
          } catch (e10) {
            if (sB(e10)) return this._returnResult({ error: e10 });
            return this._returnResult({ error: new sG("Unexpected error during initialization", e10) });
          } finally {
            await this._handleVisibilityChange(), this._debug("#_initialize()", "end");
          }
        }
        async signInAnonymously(e10) {
          var t10, r10, n10;
          try {
            let { data: s10, error: i10 } = await ij(this.fetch, "POST", `${this.url}/signup`, { headers: this.headers, body: { data: null != (r10 = null == (t10 = null == e10 ? void 0 : e10.options) ? void 0 : t10.data) ? r10 : {}, gotrue_meta_security: { captcha_token: null == (n10 = null == e10 ? void 0 : e10.options) ? void 0 : n10.captchaToken } }, xform: iL });
            if (i10 || !s10) return this._returnResult({ data: { user: null, session: null }, error: i10 });
            let a2 = s10.session, o2 = s10.user;
            return s10.session && (await this._saveSession(s10.session), await this._notifyAllSubscribers("SIGNED_IN", a2)), this._returnResult({ data: { user: o2, session: a2 }, error: null });
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: { user: null, session: null }, error: e11 });
            throw e11;
          }
        }
        async signUp(e10) {
          var t10, r10, n10;
          let s10 = null;
          try {
            let i10;
            if ("email" in e10) {
              let { email: r11, password: n11, options: a3 } = e10, o3 = null, l3 = null;
              "pkce" === this.flowType && ([o3, l3, s10] = await this._getCodeChallengeAndMethod()), i10 = await ij(this.fetch, "POST", `${this.url}/signup`, { headers: this.headers, redirectTo: this._maybeAppendFlowIdToRedirect(null == a3 ? void 0 : a3.emailRedirectTo, s10), body: { email: r11, password: n11, data: null != (t10 = null == a3 ? void 0 : a3.data) ? t10 : {}, gotrue_meta_security: { captcha_token: null == a3 ? void 0 : a3.captchaToken }, code_challenge: o3, code_challenge_method: l3 }, xform: iL });
            } else if ("phone" in e10) {
              let { phone: t11, password: s11, options: a3 } = e10;
              i10 = await ij(this.fetch, "POST", `${this.url}/signup`, { headers: this.headers, body: { phone: t11, password: s11, data: null != (r10 = null == a3 ? void 0 : a3.data) ? r10 : {}, channel: null != (n10 = null == a3 ? void 0 : a3.channel) ? n10 : "sms", gotrue_meta_security: { captcha_token: null == a3 ? void 0 : a3.captchaToken } }, xform: iL });
            } else throw new sJ("You must provide either an email or phone number and a password");
            let { data: a2, error: o2 } = i10;
            if (o2 || !a2) return await iS(this.storage, this.storageKey, s10), this._returnResult({ data: { user: null, session: null }, error: o2 });
            let l2 = a2.session, c2 = a2.user;
            return a2.session && (await this._saveSession(a2.session), await this._notifyAllSubscribers("SIGNED_IN", l2)), this._returnResult({ data: { user: c2, session: l2 }, error: null });
          } catch (e11) {
            if (await iS(this.storage, this.storageKey, s10), sB(e11)) return this._returnResult({ data: { user: null, session: null }, error: e11 });
            throw e11;
          }
        }
        async signInWithPassword(e10) {
          try {
            let t10;
            if ("email" in e10) {
              let { email: r11, password: n11, options: s10 } = e10;
              t10 = await ij(this.fetch, "POST", `${this.url}/token?grant_type=password`, { headers: this.headers, body: { email: r11, password: n11, gotrue_meta_security: { captcha_token: null == s10 ? void 0 : s10.captchaToken } }, xform: iD });
            } else if ("phone" in e10) {
              let { phone: r11, password: n11, options: s10 } = e10;
              t10 = await ij(this.fetch, "POST", `${this.url}/token?grant_type=password`, { headers: this.headers, body: { phone: r11, password: n11, gotrue_meta_security: { captcha_token: null == s10 ? void 0 : s10.captchaToken } }, xform: iD });
            } else throw new sJ("You must provide either an email or phone number and a password");
            let { data: r10, error: n10 } = t10;
            if (n10) return this._returnResult({ data: { user: null, session: null }, error: n10 });
            if (!r10 || !r10.session || !r10.user) {
              let e11 = new sK();
              return this._returnResult({ data: { user: null, session: null }, error: e11 });
            }
            return r10.session && (await this._saveSession(r10.session), await this._notifyAllSubscribers("SIGNED_IN", r10.session)), this._returnResult({ data: Object.assign({ user: r10.user, session: r10.session }, r10.weak_password ? { weakPassword: r10.weak_password } : null), error: n10 });
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: { user: null, session: null }, error: e11 });
            throw e11;
          }
        }
        async signInWithOAuth(e10) {
          var t10, r10, n10, s10;
          return await this._handleProviderSignIn(e10.provider, { redirectTo: null == (t10 = e10.options) ? void 0 : t10.redirectTo, scopes: null == (r10 = e10.options) ? void 0 : r10.scopes, queryParams: null == (n10 = e10.options) ? void 0 : n10.queryParams, skipBrowserRedirect: null == (s10 = e10.options) ? void 0 : s10.skipBrowserRedirect });
        }
        async exchangeCodeForSession(e10, t10) {
          return (await this.initializePromise, null != this.lock) ? this._acquireLock(this.lockAcquireTimeout, async () => this._exchangeCodeForSession(e10, t10)) : this._exchangeCodeForSession(e10, t10);
        }
        async signInWithWeb3(e10) {
          let { chain: t10 } = e10;
          switch (t10) {
            case "ethereum":
              return await this.signInWithEthereum(e10);
            case "solana":
              return await this.signInWithSolana(e10);
            default:
              throw Error(`@supabase/auth-js: Unsupported chain "${t10}"`);
          }
        }
        async signInWithEthereum(e10) {
          var t10, r10, n10, s10, i10, a2, o2, l2, c2, u2, h2, d2;
          let p2, f2;
          if ("message" in e10) p2 = e10.message, f2 = e10.signature;
          else {
            let { chain: u3, wallet: h3, statement: g2, options: m2 } = e10;
            if ("object" != typeof h3 || !(null == m2 ? void 0 : m2.url)) throw Error("@supabase/auth-js: Both wallet and url must be specified in non-browser environments.");
            let y2 = new URL(null != (t10 = null == m2 ? void 0 : m2.url) ? t10 : window.location.href), b2 = await h3.request({ method: "eth_requestAccounts" }).then((e11) => e11).catch(() => {
              throw Error("@supabase/auth-js: Wallet method eth_requestAccounts is missing or invalid");
            });
            if (!b2 || 0 === b2.length) throw Error("@supabase/auth-js: No accounts available. Please ensure the wallet is connected.");
            let v2 = iV(b2[0]), w2 = null == (r10 = null == m2 ? void 0 : m2.signInWithEthereum) ? void 0 : r10.chainId;
            w2 || (w2 = parseInt(await h3.request({ method: "eth_chainId" }), 16)), p2 = (function(e11) {
              var t11;
              let { chainId: r11, domain: n11, expirationTime: s11, issuedAt: i11 = /* @__PURE__ */ new Date(), nonce: a3, notBefore: o3, requestId: l3, resources: c3, scheme: u4, uri: h4, version: d3 } = e11;
              if (!Number.isInteger(r11)) throw Error(`@supabase/auth-js: Invalid SIWE message field "chainId". Chain ID must be a EIP-155 chain ID. Provided value: ${r11}`);
              if (!n11) throw Error('@supabase/auth-js: Invalid SIWE message field "domain". Domain must be provided.');
              if (a3 && a3.length < 8) throw Error(`@supabase/auth-js: Invalid SIWE message field "nonce". Nonce must be at least 8 characters. Provided value: ${a3}`);
              if (!h4) throw Error('@supabase/auth-js: Invalid SIWE message field "uri". URI must be provided.');
              if ("1" !== d3) throw Error(`@supabase/auth-js: Invalid SIWE message field "version". Version must be '1'. Provided value: ${d3}`);
              if (null == (t11 = e11.statement) ? void 0 : t11.includes("\n")) throw Error(`@supabase/auth-js: Invalid SIWE message field "statement". Statement must not include '\\n'. Provided value: ${e11.statement}`);
              let p3 = iV(e11.address), f3 = u4 ? `${u4}://${n11}` : n11, g3 = e11.statement ? `${e11.statement}
` : "", m3 = `${f3} wants you to sign in with your Ethereum account:
${p3}

${g3}`, y3 = `URI: ${h4}
Version: ${d3}
Chain ID: ${r11}${a3 ? `
Nonce: ${a3}` : ""}
Issued At: ${i11.toISOString()}`;
              if (s11 && (y3 += `
Expiration Time: ${s11.toISOString()}`), o3 && (y3 += `
Not Before: ${o3.toISOString()}`), l3 && (y3 += `
Request ID: ${l3}`), c3) {
                let e12 = "\nResources:";
                for (let t12 of c3) {
                  if (!t12 || "string" != typeof t12) throw Error(`@supabase/auth-js: Invalid SIWE message field "resources". Every resource must be a valid string. Provided value: ${t12}`);
                  e12 += `
- ${t12}`;
                }
                y3 += e12;
              }
              return `${m3}
${y3}`;
            })({ domain: y2.host, address: v2, statement: g2, uri: y2.href, version: "1", chainId: w2, nonce: null == (n10 = null == m2 ? void 0 : m2.signInWithEthereum) ? void 0 : n10.nonce, issuedAt: null != (i10 = null == (s10 = null == m2 ? void 0 : m2.signInWithEthereum) ? void 0 : s10.issuedAt) ? i10 : /* @__PURE__ */ new Date(), expirationTime: null == (a2 = null == m2 ? void 0 : m2.signInWithEthereum) ? void 0 : a2.expirationTime, notBefore: null == (o2 = null == m2 ? void 0 : m2.signInWithEthereum) ? void 0 : o2.notBefore, requestId: null == (l2 = null == m2 ? void 0 : m2.signInWithEthereum) ? void 0 : l2.requestId, resources: null == (c2 = null == m2 ? void 0 : m2.signInWithEthereum) ? void 0 : c2.resources }), f2 = await h3.request({ method: "personal_sign", params: [(d2 = p2, "0x" + Array.from(new TextEncoder().encode(d2), (e11) => e11.toString(16).padStart(2, "0")).join("")), v2] });
          }
          try {
            let { data: t11, error: r11 } = await ij(this.fetch, "POST", `${this.url}/token?grant_type=web3`, { headers: this.headers, body: Object.assign({ chain: "ethereum", message: p2, signature: f2 }, (null == (u2 = e10.options) ? void 0 : u2.captchaToken) ? { gotrue_meta_security: { captcha_token: null == (h2 = e10.options) ? void 0 : h2.captchaToken } } : null), xform: iL });
            if (r11) throw r11;
            if (!t11 || !t11.session || !t11.user) {
              let e11 = new sK();
              return this._returnResult({ data: { user: null, session: null }, error: e11 });
            }
            return t11.session && (await this._saveSession(t11.session), await this._notifyAllSubscribers("SIGNED_IN", t11.session)), this._returnResult({ data: Object.assign({}, t11), error: r11 });
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: { user: null, session: null }, error: e11 });
            throw e11;
          }
        }
        async signInWithSolana(e10) {
          var t10, r10, n10, s10, i10, a2, o2, l2, c2, u2, h2, d2;
          let p2, f2;
          if ("message" in e10) p2 = e10.message, f2 = e10.signature;
          else {
            let { chain: h3, wallet: d3, statement: g2, options: m2 } = e10;
            if ("object" != typeof d3 || !(null == m2 ? void 0 : m2.url)) throw Error("@supabase/auth-js: Both wallet and url must be specified in non-browser environments.");
            let y2 = new URL(null != (t10 = null == m2 ? void 0 : m2.url) ? t10 : window.location.href);
            if ("signIn" in d3 && d3.signIn) {
              let e11, t11 = await d3.signIn(Object.assign(Object.assign(Object.assign({ issuedAt: (/* @__PURE__ */ new Date()).toISOString() }, null == m2 ? void 0 : m2.signInWithSolana), { version: "1", domain: y2.host, uri: y2.href }), g2 ? { statement: g2 } : null));
              if (Array.isArray(t11) && t11[0] && "object" == typeof t11[0]) e11 = t11[0];
              else if (t11 && "object" == typeof t11 && "signedMessage" in t11 && "signature" in t11) e11 = t11;
              else throw Error("@supabase/auth-js: Wallet method signIn() returned unrecognized value");
              if ("signedMessage" in e11 && "signature" in e11 && ("string" == typeof e11.signedMessage || e11.signedMessage instanceof Uint8Array) && e11.signature instanceof Uint8Array) p2 = "string" == typeof e11.signedMessage ? e11.signedMessage : new TextDecoder().decode(e11.signedMessage), f2 = e11.signature;
              else throw Error("@supabase/auth-js: Wallet method signIn() API returned object without signedMessage and signature fields");
            } else {
              if (!("signMessage" in d3) || "function" != typeof d3.signMessage || !("publicKey" in d3) || "object" != typeof d3 || !d3.publicKey || !("toBase58" in d3.publicKey) || "function" != typeof d3.publicKey.toBase58) throw Error("@supabase/auth-js: Wallet does not have a compatible signMessage() and publicKey.toBase58() API");
              p2 = [`${y2.host} wants you to sign in with your Solana account:`, d3.publicKey.toBase58(), ...g2 ? ["", g2, ""] : [""], "Version: 1", `URI: ${y2.href}`, `Issued At: ${null != (n10 = null == (r10 = null == m2 ? void 0 : m2.signInWithSolana) ? void 0 : r10.issuedAt) ? n10 : (/* @__PURE__ */ new Date()).toISOString()}`, ...(null == (s10 = null == m2 ? void 0 : m2.signInWithSolana) ? void 0 : s10.notBefore) ? [`Not Before: ${m2.signInWithSolana.notBefore}`] : [], ...(null == (i10 = null == m2 ? void 0 : m2.signInWithSolana) ? void 0 : i10.expirationTime) ? [`Expiration Time: ${m2.signInWithSolana.expirationTime}`] : [], ...(null == (a2 = null == m2 ? void 0 : m2.signInWithSolana) ? void 0 : a2.chainId) ? [`Chain ID: ${m2.signInWithSolana.chainId}`] : [], ...(null == (o2 = null == m2 ? void 0 : m2.signInWithSolana) ? void 0 : o2.nonce) ? [`Nonce: ${m2.signInWithSolana.nonce}`] : [], ...(null == (l2 = null == m2 ? void 0 : m2.signInWithSolana) ? void 0 : l2.requestId) ? [`Request ID: ${m2.signInWithSolana.requestId}`] : [], ...(null == (u2 = null == (c2 = null == m2 ? void 0 : m2.signInWithSolana) ? void 0 : c2.resources) ? void 0 : u2.length) ? ["Resources", ...m2.signInWithSolana.resources.map((e12) => `- ${e12}`)] : []].join("\n");
              let e11 = await d3.signMessage(new TextEncoder().encode(p2), "utf8");
              if (!e11 || !(e11 instanceof Uint8Array)) throw Error("@supabase/auth-js: Wallet signMessage() API returned an recognized value");
              f2 = e11;
            }
          }
          try {
            let { data: t11, error: r11 } = await ij(this.fetch, "POST", `${this.url}/token?grant_type=web3`, { headers: this.headers, body: Object.assign({ chain: "solana", message: p2, signature: it(f2) }, (null == (h2 = e10.options) ? void 0 : h2.captchaToken) ? { gotrue_meta_security: { captcha_token: null == (d2 = e10.options) ? void 0 : d2.captchaToken } } : null), xform: iL });
            if (r11) throw r11;
            if (!t11 || !t11.session || !t11.user) {
              let e11 = new sK();
              return this._returnResult({ data: { user: null, session: null }, error: e11 });
            }
            return t11.session && (await this._saveSession(t11.session), await this._notifyAllSubscribers("SIGNED_IN", t11.session)), this._returnResult({ data: Object.assign({}, t11), error: r11 });
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: { user: null, session: null }, error: e11 });
            throw e11;
          }
        }
        async _exchangeCodeForSession(e10, t10) {
          let r10 = (null == t10 ? void 0 : t10.flowId) != null, n10 = r10 ? im(null == t10 ? void 0 : t10.flowId) : null;
          r10 && !n10 && this._debug("#_exchangeCodeForSession()", "provided flowId is not a valid flow id", null == t10 ? void 0 : t10.flowId);
          let { verifier: s10, flowId: i10 } = r10 && !n10 ? { verifier: null, flowId: null } : await i_(this.storage, this.storageKey, n10), [a2, o2] = (null != s10 ? s10 : "").split("/");
          try {
            if (!a2 && "pkce" === this.flowType) throw new sY();
            let { data: t11, error: r11 } = await ij(this.fetch, "POST", `${this.url}/token?grant_type=pkce`, { headers: this.headers, body: { auth_code: e10, code_verifier: a2 }, xform: iL });
            if (await iS(this.storage, this.storageKey, i10), r11) throw r11;
            if (!t11 || !t11.session || !t11.user) {
              let e11 = new sK();
              return this._returnResult({ data: { user: null, session: null, redirectType: null }, error: e11 });
            }
            return t11.session && (await this._saveSession(t11.session), await this._notifyAllSubscribers("recovery" === o2 ? "PASSWORD_RECOVERY" : "SIGNED_IN", t11.session)), this._returnResult({ data: Object.assign(Object.assign({}, t11), { redirectType: null != o2 ? o2 : null }), error: r11 });
          } catch (e11) {
            if (await iS(this.storage, this.storageKey, i10), sB(e11)) return this._returnResult({ data: { user: null, session: null, redirectType: null }, error: e11 });
            throw e11;
          }
        }
        async signInWithIdToken(e10) {
          try {
            let { options: t10, provider: r10, token: n10, access_token: s10, nonce: i10 } = e10, { data: a2, error: o2 } = await ij(this.fetch, "POST", `${this.url}/token?grant_type=id_token`, { headers: this.headers, body: { provider: r10, id_token: n10, access_token: s10, nonce: i10, gotrue_meta_security: { captcha_token: null == t10 ? void 0 : t10.captchaToken } }, xform: iL });
            if (o2) return this._returnResult({ data: { user: null, session: null }, error: o2 });
            if (!a2 || !a2.session || !a2.user) {
              let e11 = new sK();
              return this._returnResult({ data: { user: null, session: null }, error: e11 });
            }
            return a2.session && (await this._saveSession(a2.session), await this._notifyAllSubscribers("SIGNED_IN", a2.session)), this._returnResult({ data: a2, error: o2 });
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: { user: null, session: null }, error: e11 });
            throw e11;
          }
        }
        async signInWithOtp(e10) {
          var t10, r10, n10, s10, i10;
          let a2 = null;
          try {
            if ("email" in e10) {
              let { email: n11, options: s11 } = e10, i11 = null, o2 = null;
              "pkce" === this.flowType && ([i11, o2, a2] = await this._getCodeChallengeAndMethod());
              let { error: l2 } = await ij(this.fetch, "POST", `${this.url}/otp`, { headers: this.headers, body: { email: n11, data: null != (t10 = null == s11 ? void 0 : s11.data) ? t10 : {}, create_user: null == (r10 = null == s11 ? void 0 : s11.shouldCreateUser) || r10, gotrue_meta_security: { captcha_token: null == s11 ? void 0 : s11.captchaToken }, code_challenge: i11, code_challenge_method: o2 }, redirectTo: this._maybeAppendFlowIdToRedirect(null == s11 ? void 0 : s11.emailRedirectTo, a2) });
              return this._returnResult({ data: { user: null, session: null }, error: l2 });
            }
            if ("phone" in e10) {
              let { phone: t11, options: r11 } = e10, { data: a3, error: o2 } = await ij(this.fetch, "POST", `${this.url}/otp`, { headers: this.headers, body: { phone: t11, data: null != (n10 = null == r11 ? void 0 : r11.data) ? n10 : {}, create_user: null == (s10 = null == r11 ? void 0 : r11.shouldCreateUser) || s10, gotrue_meta_security: { captcha_token: null == r11 ? void 0 : r11.captchaToken }, channel: null != (i10 = null == r11 ? void 0 : r11.channel) ? i10 : "sms" } });
              return this._returnResult({ data: { user: null, session: null, messageId: null == a3 ? void 0 : a3.message_id }, error: o2 });
            }
            throw new sJ("You must provide either an email or phone number.");
          } catch (e11) {
            if (await iS(this.storage, this.storageKey, a2), sB(e11)) return this._returnResult({ data: { user: null, session: null }, error: e11 });
            throw e11;
          }
        }
        async verifyOtp(e10) {
          var t10, r10;
          try {
            let n10, s10;
            "options" in e10 && (n10 = null == (t10 = e10.options) ? void 0 : t10.redirectTo, s10 = null == (r10 = e10.options) ? void 0 : r10.captchaToken);
            let { data: i10, error: a2 } = await ij(this.fetch, "POST", `${this.url}/verify`, { headers: this.headers, body: Object.assign(Object.assign({}, e10), { gotrue_meta_security: { captcha_token: s10 } }), redirectTo: n10, xform: iL });
            if (a2) throw a2;
            if (!i10) throw Error("An error occurred on token verification.");
            let o2 = i10.session, l2 = i10.user;
            return (null == o2 ? void 0 : o2.access_token) && (await this._saveSession(o2), await this._notifyAllSubscribers("recovery" == e10.type ? "PASSWORD_RECOVERY" : "SIGNED_IN", o2)), this._returnResult({ data: { user: l2, session: o2 }, error: null });
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: { user: null, session: null }, error: e11 });
            throw e11;
          }
        }
        async signInWithSSO(e10) {
          var t10, r10, n10;
          let s10 = null;
          try {
            let i10 = null, a2 = null;
            "pkce" === this.flowType && ([i10, a2, s10] = await this._getCodeChallengeAndMethod());
            let o2 = await ij(this.fetch, "POST", `${this.url}/sso`, { body: Object.assign(Object.assign(Object.assign(Object.assign(Object.assign({}, "providerId" in e10 ? { provider_id: e10.providerId } : null), "domain" in e10 ? { domain: e10.domain } : null), { redirect_to: this._maybeAppendFlowIdToRedirect(null == (t10 = e10.options) ? void 0 : t10.redirectTo, s10) }), (null == (r10 = null == e10 ? void 0 : e10.options) ? void 0 : r10.captchaToken) ? { gotrue_meta_security: { captcha_token: e10.options.captchaToken } } : null), { skip_http_redirect: true, code_challenge: i10, code_challenge_method: a2 }), headers: this.headers, xform: iM });
            return null == (n10 = o2.data) || n10.url, this._returnResult(o2);
          } catch (e11) {
            if (await iS(this.storage, this.storageKey, s10), sB(e11)) return this._returnResult({ data: null, error: e11 });
            throw e11;
          }
        }
        async reauthenticate() {
          return (await this.initializePromise, null != this.lock) ? await this._acquireLock(this.lockAcquireTimeout, async () => await this._reauthenticate()) : await this._reauthenticate();
        }
        async _reauthenticate() {
          try {
            return await this._useSession(async (e10) => {
              let { data: { session: t10 }, error: r10 } = e10;
              if (r10) throw r10;
              if (!t10) throw new sV();
              let { error: n10 } = await ij(this.fetch, "GET", `${this.url}/reauthenticate`, { headers: this.headers, jwt: t10.access_token });
              return this._returnResult({ data: { user: null, session: null }, error: n10 });
            });
          } catch (e10) {
            if (sB(e10)) return this._returnResult({ data: { user: null, session: null }, error: e10 });
            throw e10;
          }
        }
        async resend(e10) {
          let t10 = null;
          try {
            let r10 = `${this.url}/resend`;
            if ("email" in e10) {
              let { email: n10, type: s10, options: i10 } = e10, a2 = null, o2 = null;
              "pkce" === this.flowType && ([a2, o2, t10] = await this._getCodeChallengeAndMethod());
              let { error: l2 } = await ij(this.fetch, "POST", r10, { headers: this.headers, body: { email: n10, type: s10, gotrue_meta_security: { captcha_token: null == i10 ? void 0 : i10.captchaToken }, code_challenge: a2, code_challenge_method: o2 }, redirectTo: this._maybeAppendFlowIdToRedirect(null == i10 ? void 0 : i10.emailRedirectTo, t10) });
              return l2 && await iS(this.storage, this.storageKey, t10), this._returnResult({ data: { user: null, session: null }, error: l2 });
            }
            if ("phone" in e10) {
              let { phone: t11, type: n10, options: s10 } = e10, { data: i10, error: a2 } = await ij(this.fetch, "POST", r10, { headers: this.headers, body: { phone: t11, type: n10, gotrue_meta_security: { captcha_token: null == s10 ? void 0 : s10.captchaToken } } });
              return this._returnResult({ data: { user: null, session: null, messageId: null == i10 ? void 0 : i10.message_id }, error: a2 });
            }
            throw new sJ("You must provide either an email or phone number and a type");
          } catch (e11) {
            if (await iS(this.storage, this.storageKey, t10), sB(e11)) return this._returnResult({ data: { user: null, session: null }, error: e11 });
            throw e11;
          }
        }
        async getSession() {
          return (await this.initializePromise, null != this.lock) ? await this._acquireLock(this.lockAcquireTimeout, async () => this._useSession(async (e10) => e10)) : await this._useSession(async (e10) => e10);
        }
        async _acquireLock(e10, t10) {
          this._debug("#_acquireLock", "begin", e10);
          try {
            if (this.lockAcquired) {
              let e11 = this.pendingInLock.length ? this.pendingInLock[this.pendingInLock.length - 1] : Promise.resolve(), r10 = (async () => (await e11, await t10()))();
              return this.pendingInLock.push((async () => {
                try {
                  await r10;
                } catch (e12) {
                }
              })()), r10;
            }
            return await this.lock(`lock:${this.storageKey}`, e10, async () => {
              this._debug("#_acquireLock", "lock acquired for storage key", this.storageKey);
              try {
                this.lockAcquired = true;
                let e11 = t10();
                for (this.pendingInLock.push((async () => {
                  try {
                    await e11;
                  } catch (e12) {
                  }
                })()), await e11; this.pendingInLock.length; ) {
                  let e12 = [...this.pendingInLock];
                  await Promise.all(e12), this.pendingInLock.splice(0, e12.length);
                }
                return await e11;
              } finally {
                this._debug("#_acquireLock", "lock released for storage key", this.storageKey), this.lockAcquired = false;
              }
            });
          } finally {
            this._debug("#_acquireLock", "end");
          }
        }
        async _useSession(e10) {
          this._debug("#_useSession", "begin");
          try {
            let t10 = await this.__loadSession();
            return await e10(t10);
          } finally {
            this._debug("#_useSession", "end");
          }
        }
        async __loadSession() {
          this._debug("#__loadSession()", "begin"), null == this.lock || this.lockAcquired || this._debug("#__loadSession()", "used outside of an acquired lock!", Error().stack);
          try {
            let e10 = null, t10 = await ia(this.storage, this.storageKey);
            if (this._debug("#getSession()", "session from storage", t10), null !== t10 && (this._isValidSession(t10) ? e10 = t10 : (this._debug("#getSession()", "session from storage is not valid"), await this._removeSession())), !e10) return { data: { session: null }, error: null };
            let r10 = !!e10.expires_at && 1e3 * e10.expires_at - Date.now() < 9e4;
            if (this._debug("#__loadSession()", `session has${r10 ? "" : " not"} expired`, "expires_at", e10.expires_at), !r10) return { data: { session: await this._hydrateSessionUser(e10) }, error: null };
            let { data: n10, error: s10 } = await this._callRefreshToken(e10.refresh_token);
            if (s10) {
              let e11 = await ia(this.storage, this.storageKey);
              if (e11 && this._isValidSession(e11) && e11.expires_at && 1e3 * e11.expires_at > Date.now()) return this._returnResult({ data: { session: await this._hydrateSessionUser(e11) }, error: null });
              return this._returnResult({ data: { session: null }, error: s10 });
            }
            return this._returnResult({ data: { session: n10 }, error: null });
          } finally {
            this._debug("#__loadSession()", "end");
          }
        }
        async _hydrateSessionUser(e10) {
          if (this.userStorage) {
            let t11 = await ia(this.userStorage, this.storageKey + "-user");
            e10.user = (null == t11 ? void 0 : t11.user) ? t11.user : iA();
          }
          if (this.storage.isServer && e10.user && !e10.user.__isUserNotAvailableProxy) {
            var t10;
            let r10 = { value: this.suppressGetSessionWarning };
            t10 = e10.user, e10.user = new Proxy(t10, { get: (e11, t11, n10) => {
              if ("__isInsecureUserWarningProxy" === t11) return true;
              if ("symbol" == typeof t11) {
                let r11 = t11.toString();
                if ("Symbol(Symbol.toPrimitive)" === r11 || "Symbol(Symbol.toStringTag)" === r11 || "Symbol(util.inspect.custom)" === r11 || "Symbol(nodejs.util.inspect.custom)" === r11) return Reflect.get(e11, t11, n10);
              }
              return r10.value || "string" != typeof t11 || (console.warn("Using the user object as returned from supabase.auth.getSession() or from some supabase.auth.onAuthStateChange() events could be insecure! This value comes directly from the storage medium (usually cookies on the server) and may not be authentic. Use supabase.auth.getUser() instead which authenticates the data by contacting the Supabase Auth server."), r10.value = true), Reflect.get(e11, t11, n10);
            } }), r10.value && (this.suppressGetSessionWarning = true);
          }
          return e10;
        }
        async getUser(e10) {
          let t10;
          return e10 ? await this._getUser(e10) : (await this.initializePromise, (t10 = null != this.lock ? await this._acquireLock(this.lockAcquireTimeout, async () => await this._getUser()) : await this._getUser()).data.user && (this.suppressGetSessionWarning = true), t10);
        }
        async _getUser(e10) {
          try {
            if (e10) return await ij(this.fetch, "GET", `${this.url}/user`, { headers: this.headers, jwt: e10, xform: iU });
            return await this._useSession(async (e11) => {
              var t10, r10, n10;
              let { data: s10, error: i10 } = e11;
              if (i10) throw i10;
              return (null == (t10 = s10.session) ? void 0 : t10.access_token) || this.hasCustomAuthorizationHeader ? await ij(this.fetch, "GET", `${this.url}/user`, { headers: this.headers, jwt: null != (n10 = null == (r10 = s10.session) ? void 0 : r10.access_token) ? n10 : void 0, xform: iU }) : { data: { user: null }, error: new sV() };
            });
          } catch (e11) {
            if (sB(e11)) return sz(e11) && await this._removeSession(), this._returnResult({ data: { user: null }, error: e11 });
            throw e11;
          }
        }
        async updateUser(e10, t10 = {}) {
          return (await this.initializePromise, null != this.lock) ? await this._acquireLock(this.lockAcquireTimeout, async () => await this._updateUser(e10, t10)) : await this._updateUser(e10, t10);
        }
        async _updateUser(e10, t10 = {}) {
          let r10 = null;
          try {
            return await this._useSession(async (n10) => {
              let { data: s10, error: i10 } = n10;
              if (i10) throw i10;
              if (!s10.session) throw new sV();
              let a2 = s10.session, o2 = null, l2 = null;
              "pkce" === this.flowType && null != e10.email && ([o2, l2, r10] = await this._getCodeChallengeAndMethod());
              let { data: c2, error: u2 } = await ij(this.fetch, "PUT", `${this.url}/user`, { headers: this.headers, redirectTo: this._maybeAppendFlowIdToRedirect(null == t10 ? void 0 : t10.emailRedirectTo, r10), body: Object.assign(Object.assign({}, e10), { code_challenge: o2, code_challenge_method: l2 }), jwt: a2.access_token, xform: iU });
              if (u2) throw u2;
              return a2.user = c2.user, await this._saveSession(a2), await this._notifyAllSubscribers("USER_UPDATED", a2), this._returnResult({ data: { user: a2.user }, error: null });
            });
          } catch (e11) {
            if (await iS(this.storage, this.storageKey, r10), sB(e11)) return this._returnResult({ data: { user: null }, error: e11 });
            throw e11;
          }
        }
        async setSession(e10) {
          return (await this.initializePromise, null != this.lock) ? await this._acquireLock(this.lockAcquireTimeout, async () => await this._setSession(e10)) : await this._setSession(e10);
        }
        async _setSession(e10) {
          try {
            if (!e10.access_token || !e10.refresh_token) throw new sV();
            let t10 = Date.now() / 1e3, r10 = t10, n10 = true, s10 = null, { payload: i10 } = ic(e10.access_token);
            if (i10.exp && (n10 = (r10 = i10.exp) <= t10), n10) {
              let { data: t11, error: r11 } = await this._callRefreshToken(e10.refresh_token);
              if (r11) return this._returnResult({ data: { user: null, session: null }, error: r11 });
              if (!t11) return { data: { user: null, session: null }, error: null };
              s10 = t11;
            } else {
              let { data: n11, error: i11 } = await this._getUser(e10.access_token);
              if (i11) return this._returnResult({ data: { user: null, session: null }, error: i11 });
              s10 = { access_token: e10.access_token, refresh_token: e10.refresh_token, user: n11.user, token_type: "bearer", expires_in: r10 - t10, expires_at: r10 }, await this._saveSession(s10), await this._notifyAllSubscribers("SIGNED_IN", s10);
            }
            return this._returnResult({ data: { user: s10.user, session: s10 }, error: null });
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: { session: null, user: null }, error: e11 });
            throw e11;
          }
        }
        async refreshSession(e10) {
          return (await this.initializePromise, null != this.lock) ? await this._acquireLock(this.lockAcquireTimeout, async () => await this._refreshSession(e10)) : await this._refreshSession(e10);
        }
        async _refreshSession(e10) {
          try {
            return await this._useSession(async (t10) => {
              var r10;
              if (!e10) {
                let { data: n11, error: s11 } = t10;
                if (s11) throw s11;
                e10 = null != (r10 = n11.session) ? r10 : void 0;
              }
              if (!(null == e10 ? void 0 : e10.refresh_token)) throw new sV();
              let { data: n10, error: s10 } = await this._callRefreshToken(e10.refresh_token);
              return s10 ? this._returnResult({ data: { user: null, session: null }, error: s10 }) : n10 ? this._returnResult({ data: { user: n10.user, session: n10 }, error: null }) : this._returnResult({ data: { user: null, session: null }, error: null });
            });
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: { user: null, session: null }, error: e11 });
            throw e11;
          }
        }
        async _getSessionFromURL(e10, t10) {
          try {
            throw new sX("No browser detected.");
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: { session: null, redirectType: null }, error: e11 });
            throw e11;
          }
        }
        _isImplicitGrantCallback(e10) {
          return "function" == typeof this.detectSessionInUrl ? this.detectSessionInUrl(new URL(window.location.href), e10) : !!(e10.access_token || e10.error || e10.error_description || e10.error_code);
        }
        async _isPKCECallback(e10) {
          if (!e10.code) return false;
          let t10 = im(e10[sM]);
          return !!(t10 && await ia(this.storage, iy(this.storageKey, t10))) || !!await ia(this.storage, `${this.storageKey}-code-verifier`);
        }
        async signOut(e10 = { scope: "global" }) {
          return (await this.initializePromise, null != this.lock) ? await this._acquireLock(this.lockAcquireTimeout, async () => await this._signOut(e10)) : await this._signOut(e10);
        }
        async _signOut({ scope: e10 = "global" } = {}) {
          return await this._useSession(async (t10) => {
            var r10;
            let n10 = async () => {
              await this._removeSession();
            }, { data: s10, error: i10 } = t10;
            if (i10 && !sz(i10)) return "local" === e10 && sZ(i10) && await n10(), this._returnResult({ error: i10 });
            let a2 = null == (r10 = s10.session) ? void 0 : r10.access_token, o2 = null, l2 = (e11) => {
              if (o2) throw o2.thrown;
              return e11;
            };
            if ("local" === e10) try {
              await n10();
            } catch (e11) {
              o2 = { thrown: e11 };
            }
            if (a2) {
              let { error: t11 } = await this.admin.signOut(a2, e10);
              if (t11 && !(sH(t11) && (404 === t11.status || 401 === t11.status || 403 === t11.status) || sz(t11))) return l2(this._returnResult({ error: t11 }));
            }
            return "global" === e10 && await n10(), l2(this._returnResult({ error: null }));
          });
        }
        onAuthStateChange(e10) {
          let t10 = /* @__PURE__ */ Symbol("auth-callback"), r10 = { id: t10, callback: e10, unsubscribe: () => {
            this._debug("#unsubscribe()", "state change callback with id removed", t10), this.stateChangeEmitters.delete(t10);
          } };
          return this._debug("#onAuthStateChange()", "registered callback with id", t10), this.stateChangeEmitters.set(t10, r10), (async () => {
            await this.initializePromise, null != this.lock ? await this._acquireLock(this.lockAcquireTimeout, async () => {
              this._emitInitialSession(t10);
            }) : await this._emitInitialSession(t10);
          })(), { data: { subscription: r10 } };
        }
        async _emitInitialSession(e10) {
          return await this._useSession(async (t10) => {
            var r10, n10;
            try {
              let { data: { session: n11 }, error: s10 } = t10;
              if (s10) throw s10;
              await (null == (r10 = this.stateChangeEmitters.get(e10)) ? void 0 : r10.callback("INITIAL_SESSION", n11)), this._debug("INITIAL_SESSION", "callback id", e10, "session", n11);
            } catch (t11) {
              if (await (null == (n10 = this.stateChangeEmitters.get(e10)) ? void 0 : n10.callback("INITIAL_SESSION", null)), this._debug("INITIAL_SESSION", "callback id", e10, "error", t11), s1(t11)) return;
              sz(t11) || sZ(t11) || sH(t11) && ("refresh_token_not_found" === t11.code || "refresh_token_already_used" === t11.code || "session_expired" === t11.code) ? console.warn(t11) : console.error(t11);
            }
          });
        }
        async resetPasswordForEmail(e10, t10 = {}) {
          let r10 = null, n10 = null, s10 = null;
          "pkce" === this.flowType && ([r10, n10, s10] = await this._getCodeChallengeAndMethod(true));
          try {
            return await ij(this.fetch, "POST", `${this.url}/recover`, { body: { email: e10, code_challenge: r10, code_challenge_method: n10, gotrue_meta_security: { captcha_token: t10.captchaToken } }, headers: this.headers, redirectTo: this._maybeAppendFlowIdToRedirect(t10.redirectTo, s10) });
          } catch (e11) {
            if (await iS(this.storage, this.storageKey, s10), sB(e11)) return this._returnResult({ data: null, error: e11 });
            throw e11;
          }
        }
        async getUserIdentities() {
          var e10;
          try {
            let { data: t10, error: r10 } = await this.getUser();
            if (r10) throw r10;
            return this._returnResult({ data: { identities: null != (e10 = t10.user.identities) ? e10 : [] }, error: null });
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: null, error: e11 });
            throw e11;
          }
        }
        async linkIdentity(e10) {
          return "token" in e10 ? this.linkIdentityIdToken(e10) : this.linkIdentityOAuth(e10);
        }
        async linkIdentityOAuth(e10) {
          let t10 = null;
          try {
            let { data: r10, error: n10 } = await this._useSession(async (r11) => {
              var n11, s10, i10, a2, o2;
              let { data: l2, error: c2 } = r11;
              if (c2) throw c2;
              let { url: u2, flowId: h2 } = await this._getUrlForProvider(`${this.url}/user/identities/authorize`, e10.provider, { redirectTo: null == (n11 = e10.options) ? void 0 : n11.redirectTo, scopes: null == (s10 = e10.options) ? void 0 : s10.scopes, queryParams: null == (i10 = e10.options) ? void 0 : i10.queryParams, skipBrowserRedirect: true });
              return t10 = h2, await ij(this.fetch, "GET", u2, { headers: this.headers, jwt: null != (o2 = null == (a2 = l2.session) ? void 0 : a2.access_token) ? o2 : void 0 });
            });
            if (n10) throw n10;
            return this._returnResult({ data: { provider: e10.provider, url: null == r10 ? void 0 : r10.url, flowId: t10 }, error: null });
          } catch (r10) {
            if (sB(r10)) return this._returnResult({ data: { provider: e10.provider, url: null, flowId: t10 }, error: r10 });
            throw r10;
          }
        }
        async linkIdentityIdToken(e10) {
          return await this._useSession(async (t10) => {
            var r10;
            try {
              let { error: n10, data: { session: s10 } } = t10;
              if (n10) throw n10;
              let { options: i10, provider: a2, token: o2, access_token: l2, nonce: c2 } = e10, { data: u2, error: h2 } = await ij(this.fetch, "POST", `${this.url}/token?grant_type=id_token`, { headers: this.headers, jwt: null != (r10 = null == s10 ? void 0 : s10.access_token) ? r10 : void 0, body: { provider: a2, id_token: o2, access_token: l2, nonce: c2, link_identity: true, gotrue_meta_security: { captcha_token: null == i10 ? void 0 : i10.captchaToken } }, xform: iL });
              if (h2) return this._returnResult({ data: { user: null, session: null }, error: h2 });
              if (!u2 || !u2.session || !u2.user) return this._returnResult({ data: { user: null, session: null }, error: new sK() });
              return u2.session && (await this._saveSession(u2.session), await this._notifyAllSubscribers("USER_UPDATED", u2.session)), this._returnResult({ data: u2, error: h2 });
            } catch (e11) {
              if (await iS(this.storage, this.storageKey, null), sB(e11)) return this._returnResult({ data: { user: null, session: null }, error: e11 });
              throw e11;
            }
          });
        }
        async unlinkIdentity(e10) {
          try {
            return await this._useSession(async (t10) => {
              var r10, n10;
              let { data: s10, error: i10 } = t10;
              if (i10) throw i10;
              return await ij(this.fetch, "DELETE", `${this.url}/user/identities/${e10.identity_id}`, { headers: this.headers, jwt: null != (n10 = null == (r10 = s10.session) ? void 0 : r10.access_token) ? n10 : void 0 });
            });
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: null, error: e11 });
            throw e11;
          }
        }
        async _refreshAccessToken(e10) {
          let t10 = "#_refreshAccessToken()";
          this._debug(t10, "begin");
          try {
            var r10, n10;
            let s10 = Date.now();
            return await (r10 = async (r11) => (r11 > 0 && await iu(200 * Math.pow(2, r11 - 1)), this._debug(t10, "refreshing attempt", r11), await ij(this.fetch, "POST", `${this.url}/token?grant_type=refresh_token`, { body: { refresh_token: e10 }, headers: this.headers, xform: iL })), n10 = (e11, t11) => {
              let r11 = 200 * Math.pow(2, e11);
              return t11 && sZ(t11) && Date.now() + r11 - s10 < 3e4;
            }, new Promise((e11, t11) => {
              (async () => {
                for (let s11 = 0; s11 < 1 / 0; s11++) try {
                  let t12 = await r10(s11);
                  if (!n10(s11, null)) return void e11(t12);
                } catch (e12) {
                  if (!n10(s11, e12)) return void t11(e12);
                }
              })();
            }));
          } catch (e11) {
            if (this._debug(t10, "error", e11), sB(e11)) return this._returnResult({ data: { session: null, user: null }, error: e11 });
            throw e11;
          } finally {
            this._debug(t10, "end");
          }
        }
        _isValidSession(e10) {
          return "object" == typeof e10 && null !== e10 && "access_token" in e10 && "refresh_token" in e10 && "expires_at" in e10;
        }
        async _handleProviderSignIn(e10, t10) {
          let { url: r10, flowId: n10 } = await this._getUrlForProvider(`${this.url}/authorize`, e10, { redirectTo: t10.redirectTo, scopes: t10.scopes, queryParams: t10.queryParams });
          return this._debug("#_handleProviderSignIn()", "provider", e10, "options", t10, "url", r10), { data: { provider: e10, url: r10, flowId: n10 }, error: null };
        }
        async _recoverAndRefresh() {
          var e10, t10;
          let r10 = "#_recoverAndRefresh()";
          this._debug(r10, "begin");
          try {
            let n10 = await ia(this.storage, this.storageKey);
            if (n10 && this.userStorage) {
              let t11 = await ia(this.userStorage, this.storageKey + "-user");
              !this.storage.isServer && Object.is(this.storage, this.userStorage) && !t11 && (t11 = { user: n10.user }, await ii(this.userStorage, this.storageKey + "-user", t11)), n10.user = null != (e10 = null == t11 ? void 0 : t11.user) ? e10 : iA();
            } else if (n10 && !n10.user && !n10.user) {
              let e11 = await ia(this.storage, this.storageKey + "-user");
              e11 && (null == e11 ? void 0 : e11.user) ? (n10.user = e11.user, await io(this.storage, this.storageKey + "-user"), await ii(this.storage, this.storageKey, n10)) : n10.user = iA();
            }
            if (this._debug(r10, "session from storage", n10), !this._isValidSession(n10)) {
              this._debug(r10, "session is not valid"), null !== n10 && await this._removeSession();
              return;
            }
            let s10 = (null != (t10 = n10.expires_at) ? t10 : 1 / 0) * 1e3 - Date.now() < 9e4;
            if (this._debug(r10, `session has${s10 ? "" : " not"} expired with margin of 90000s`), s10) {
              if (this.autoRefreshToken && n10.refresh_token) {
                let { error: e11 } = await this._callRefreshToken(n10.refresh_token);
                e11 && (s1(e11) ? this._debug(r10, "refresh discarded by commit guard", e11) : this._debug(r10, "refresh failed", e11));
              }
            } else if (n10.user && true === n10.user.__isUserNotAvailableProxy) try {
              let { data: e11, error: t11 } = await this._getUser(n10.access_token);
              !t11 && (null == e11 ? void 0 : e11.user) ? (n10.user = e11.user, await this._saveSession(n10), await this._notifyAllSubscribers("SIGNED_IN", n10)) : this._debug(r10, "could not get user data, skipping SIGNED_IN notification");
            } catch (e11) {
              console.error("Error getting user data:", e11), this._debug(r10, "error getting user data, skipping SIGNED_IN notification", e11);
            }
            else await this._notifyAllSubscribers("SIGNED_IN", n10);
          } catch (e11) {
            this._debug(r10, "error", e11), sZ(e11) ? console.warn(e11) : console.error(e11);
            return;
          } finally {
            this._debug(r10, "end");
          }
        }
        async _callRefreshToken(e10) {
          var t10, r10;
          if (!e10) throw new sV();
          if (this.refreshingDeferred) return this.refreshingDeferred.promise;
          if (this.lastRefreshFailure && this.lastRefreshFailure.refreshToken === e10 && Date.now() < this.lastRefreshFailure.expiresAt) return this._debug("#_callRefreshToken()", "returning cached failure (cooldown active)"), this.lastRefreshFailure.result;
          let n10 = "#_callRefreshToken()";
          this._debug(n10, "begin");
          try {
            this.refreshingDeferred = new il(), this.refreshingDeferred.promise.then(void 0, () => {
            });
            let t11 = await ia(this.storage, this.storageKey), { data: r11, error: s10 } = await this._refreshAccessToken(e10);
            if (s10) throw s10;
            if (!r11.session) throw new sV();
            let i10 = await ia(this.storage, this.storageKey);
            if (null !== t11 && (null === i10 || i10.refresh_token !== t11.refresh_token)) {
              this._debug(n10, "commit guard: storage changed since refresh started, discarding rotated tokens", { startedWith: "present", nowHolds: i10 ? "replaced" : "cleared" });
              let e11 = { data: null, error: new s0() };
              return this.refreshingDeferred.resolve(e11), e11;
            }
            let a2 = this._sessionRemovalEpoch;
            if (await this._saveSession(r11.session), this._sessionRemovalEpoch !== a2) {
              this._debug(n10, "commit guard (post-save): _removeSession ran during _saveSession, undoing write"), await io(this.storage, this.storageKey), this.userStorage && await io(this.userStorage, this.storageKey + "-user");
              let e11 = { data: null, error: new s0() };
              return this.refreshingDeferred.resolve(e11), e11;
            }
            await this._notifyAllSubscribers("TOKEN_REFRESHED", r11.session);
            let o2 = { data: r11.session, error: null };
            return this.lastRefreshFailure = null, this.refreshingDeferred.resolve(o2), o2;
          } catch (s10) {
            if (this._debug(n10, "error", s10), sB(s10)) {
              let r11 = { data: null, error: s10 };
              if (!sZ(s10)) {
                let e11 = await ia(this.storage, this.storageKey);
                (null == e11 ? void 0 : e11.expires_at) && 1e3 * e11.expires_at > Date.now() ? this._debug(n10, "proactive refresh failed, access token still valid \u2014 preserving session") : await this._removeSession();
              }
              return this.lastRefreshFailure = { refreshToken: e10, result: r11, expiresAt: Date.now() + 6e4 }, null == (t10 = this.refreshingDeferred) || t10.resolve(r11), r11;
            }
            throw null == (r10 = this.refreshingDeferred) || r10.reject(s10), s10;
          } finally {
            this.refreshingDeferred = null, this._debug(n10, "end");
          }
        }
        async _notifyAllSubscribers(e10, t10, r10 = true) {
          if (null !== this._pendingInitNotifications && r10) return void this._pendingInitNotifications.push({ event: e10, session: t10, broadcast: r10 });
          let n10 = `#_notifyAllSubscribers(${e10})`;
          this._debug(n10, "begin", t10, `broadcast = ${r10}`);
          try {
            this.broadcastChannel && r10 && this.broadcastChannel.postMessage({ event: e10, session: t10 });
            let n11 = [], s10 = Array.from(this.stateChangeEmitters.values()).map(async (r11) => {
              try {
                await r11.callback(e10, t10);
              } catch (e11) {
                n11.push(e11);
              }
            });
            if (await Promise.all(s10), n11.length > 0) {
              for (let e11 = 0; e11 < n11.length; e11 += 1) console.error(n11[e11]);
              throw n11[0];
            }
          } finally {
            this._debug(n10, "end");
          }
        }
        async _saveSession(e10) {
          this._debug("#_saveSession()", e10), this.suppressGetSessionWarning = true;
          let t10 = Object.assign({}, e10), r10 = t10.user && true === t10.user.__isUserNotAvailableProxy;
          if (this.userStorage) {
            !r10 && t10.user && await ii(this.userStorage, this.storageKey + "-user", { user: t10.user });
            let e11 = Object.assign({}, t10);
            delete e11.user;
            let n10 = iO(e11);
            await ii(this.storage, this.storageKey, n10);
          } else {
            let e11 = iO(t10);
            await ii(this.storage, this.storageKey, e11);
          }
        }
        async _removeSession() {
          this._sessionRemovalEpoch += 1, this._debug("#_removeSession()"), this.lastRefreshFailure = null, this.suppressGetSessionWarning = false, await io(this.storage, this.storageKey), await iE(this.storage, this.storageKey), await io(this.storage, this.storageKey + "-user"), this.userStorage && await io(this.userStorage, this.storageKey + "-user"), await this._notifyAllSubscribers("SIGNED_OUT", null);
        }
        _removeVisibilityChangedCallback() {
          this._debug("#_removeVisibilityChangedCallback()"), this.visibilityChangedCallback, this.visibilityChangedCallback = null;
        }
        async _startAutoRefresh() {
          await this._stopAutoRefresh(), this._debug("#_startAutoRefresh()");
          let e10 = setInterval(() => this._autoRefreshTokenTick(), 3e4);
          this.autoRefreshTicker = e10, e10 && "object" == typeof e10 && "function" == typeof e10.unref ? e10.unref() : "u" > typeof Deno && "function" == typeof Deno.unrefTimer && Deno.unrefTimer(e10);
          let t10 = setTimeout(async () => {
            await this.initializePromise, await this._autoRefreshTokenTick();
          }, 0);
          this.autoRefreshTickTimeout = t10, t10 && "object" == typeof t10 && "function" == typeof t10.unref ? t10.unref() : "u" > typeof Deno && "function" == typeof Deno.unrefTimer && Deno.unrefTimer(t10);
        }
        async _stopAutoRefresh() {
          this._debug("#_stopAutoRefresh()");
          let e10 = this.autoRefreshTicker;
          this.autoRefreshTicker = null, e10 && clearInterval(e10);
          let t10 = this.autoRefreshTickTimeout;
          this.autoRefreshTickTimeout = null, t10 && clearTimeout(t10);
        }
        async startAutoRefresh() {
          this._removeVisibilityChangedCallback(), await this._startAutoRefresh();
        }
        async stopAutoRefresh() {
          this._removeVisibilityChangedCallback(), await this._stopAutoRefresh();
        }
        async dispose() {
          var e10;
          this._removeVisibilityChangedCallback(), await this._stopAutoRefresh(), null == (e10 = this.broadcastChannel) || e10.close(), this.broadcastChannel = null, this.stateChangeEmitters.clear();
        }
        async _autoRefreshTokenTick() {
          if (this._debug("#_autoRefreshTokenTick()", "begin"), null != this.lock) {
            try {
              await this._acquireLock(0, async () => {
                try {
                  let e10 = Date.now();
                  try {
                    return await this._useSession(async (t10) => {
                      let { data: { session: r10 } } = t10;
                      if (!r10 || !r10.refresh_token || !r10.expires_at) return void this._debug("#_autoRefreshTokenTick()", "no session");
                      let n10 = Math.floor((1e3 * r10.expires_at - e10) / 3e4);
                      this._debug("#_autoRefreshTokenTick()", `access token expires in ${n10} ticks, a tick lasts 30000ms, refresh threshold is 3 ticks`), n10 <= 3 && await this._callRefreshToken(r10.refresh_token);
                    });
                  } catch (e11) {
                    console.error("Auto refresh tick failed with error. This is likely a transient error.", e11);
                  }
                } finally {
                  this._debug("#_autoRefreshTokenTick()", "end");
                }
              });
            } catch (e10) {
              if (e10 instanceof iW) this._debug("auto refresh token tick lock not available");
              else throw e10;
            }
            return;
          }
          if (null !== this.refreshingDeferred) return void this._debug("#_autoRefreshTokenTick()", "refresh already in flight, skipping");
          try {
            let e10 = Date.now();
            try {
              await this._useSession(async (t10) => {
                let { data: { session: r10 } } = t10;
                if (!r10 || !r10.refresh_token || !r10.expires_at) return void this._debug("#_autoRefreshTokenTick()", "no session");
                let n10 = Math.floor((1e3 * r10.expires_at - e10) / 3e4);
                this._debug("#_autoRefreshTokenTick()", `access token expires in ${n10} ticks, a tick lasts 30000ms, refresh threshold is 3 ticks`), n10 <= 3 && await this._callRefreshToken(r10.refresh_token);
              });
            } catch (e11) {
              console.error("Auto refresh tick failed with error. This is likely a transient error.", e11);
            }
          } finally {
            this._debug("#_autoRefreshTokenTick()", "end");
          }
        }
        async _handleVisibilityChange() {
          return this._debug("#_handleVisibilityChange()"), this.autoRefreshToken && this.startAutoRefresh(), false;
        }
        async _onVisibilityChanged(e10) {
          let t10 = `#_onVisibilityChanged(${e10})`;
          if (this._debug(t10, "visibilityState", document.visibilityState), "visible" === document.visibilityState) {
            if (this.autoRefreshToken && this._startAutoRefresh(), !e10) if (await this.initializePromise, null != this.lock) await this._acquireLock(this.lockAcquireTimeout, async () => {
              "visible" !== document.visibilityState ? this._debug(t10, "acquired the lock to recover the session, but the browser visibilityState is no longer visible, aborting") : await this._recoverAndRefresh();
            });
            else {
              if ("visible" !== document.visibilityState) return void this._debug(t10, "visibilityState is no longer visible, skipping recovery");
              await this._recoverAndRefresh();
            }
          } else "hidden" === document.visibilityState && this.autoRefreshToken && this._stopAutoRefresh();
        }
        async _getUrlForProvider(e10, t10, r10) {
          let n10 = null == r10 ? void 0 : r10.redirectTo, s10 = null, i10 = null, a2 = null;
          "pkce" === this.flowType && ([s10, i10, a2] = await this._getCodeChallengeAndMethod(), n10 = this._maybeAppendFlowIdToRedirect(n10, a2));
          let o2 = [`provider=${encodeURIComponent(t10)}`];
          if (n10 && o2.push(`redirect_to=${encodeURIComponent(n10)}`), (null == r10 ? void 0 : r10.scopes) && o2.push(`scopes=${encodeURIComponent(r10.scopes)}`), null != s10 && null != i10) {
            let e11 = new URLSearchParams({ code_challenge: `${encodeURIComponent(s10)}`, code_challenge_method: `${encodeURIComponent(i10)}` });
            o2.push(e11.toString());
          }
          if (null == r10 ? void 0 : r10.queryParams) {
            let e11 = new URLSearchParams(r10.queryParams);
            o2.push(e11.toString());
          }
          return (null == r10 ? void 0 : r10.skipBrowserRedirect) && o2.push(`skip_http_redirect=${r10.skipBrowserRedirect}`), { url: `${e10}?${o2.join("&")}`, flowId: a2 };
        }
        _maybeAppendFlowIdToRedirect(e10, t10) {
          return e10 && t10 && this.experimental.appendPkceFlowIdToRedirects ? (function(e11, t11) {
            let r10 = e11.indexOf("#"), n10 = -1 === r10 ? e11 : e11.slice(0, r10), s10 = -1 === r10 ? "" : e11.slice(r10), i10 = n10.indexOf("?");
            if (-1 !== i10) {
              let e12 = n10.slice(0, i10), t12 = n10.slice(i10 + 1).split("&").filter((e13) => "" !== e13 && e13 !== sM && !e13.startsWith(`${sM}=`));
              n10 = t12.length > 0 ? `${e12}?${t12.join("&")}` : e12;
            }
            let a2 = n10.includes("?") ? "&" : "?";
            return `${n10}${a2}${sM}=${encodeURIComponent(t11)}${s10}`;
          })(e10, t10) : null != e10 ? e10 : void 0;
        }
        async _getCodeChallengeAndMethod(e10 = false) {
          return ik(this.storage, this.storageKey, e10, (e11) => this._debug("#_getCodeChallengeAndMethod()", "evicted oldest pending PKCE verifier slot", e11));
        }
        async _unenroll(e10) {
          try {
            return await this._useSession(async (t10) => {
              var r10;
              let { data: n10, error: s10 } = t10;
              return s10 ? this._returnResult({ data: null, error: s10 }) : await ij(this.fetch, "DELETE", `${this.url}/factors/${e10.factorId}`, { headers: this.headers, jwt: null == (r10 = null == n10 ? void 0 : n10.session) ? void 0 : r10.access_token });
            });
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: null, error: e11 });
            throw e11;
          }
        }
        async _enroll(e10) {
          try {
            return await this._useSession(async (t10) => {
              var r10, n10;
              let { data: s10, error: i10 } = t10;
              if (i10) return this._returnResult({ data: null, error: i10 });
              let a2 = Object.assign({ friendly_name: e10.friendlyName, factor_type: e10.factorType }, "phone" === e10.factorType ? { phone: e10.phone } : "totp" === e10.factorType ? { issuer: e10.issuer } : {}), { data: o2, error: l2 } = await ij(this.fetch, "POST", `${this.url}/factors`, { body: a2, headers: this.headers, jwt: null == (r10 = null == s10 ? void 0 : s10.session) ? void 0 : r10.access_token });
              return l2 ? this._returnResult({ data: null, error: l2 }) : ("totp" === e10.factorType && "totp" === o2.type && (null == (n10 = null == o2 ? void 0 : o2.totp) ? void 0 : n10.qr_code) && (o2.totp.qr_code = `data:image/svg+xml;utf-8,${o2.totp.qr_code}`), this._returnResult({ data: o2, error: null }));
            });
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: null, error: e11 });
            throw e11;
          }
        }
        async _verify(e10) {
          let t10 = async () => {
            try {
              return await this._useSession(async (t11) => {
                var r10;
                let { data: n10, error: s10 } = t11;
                if (s10) return this._returnResult({ data: null, error: s10 });
                let i10 = Object.assign({ challenge_id: e10.challengeId }, "webauthn" in e10 ? { webauthn: Object.assign(Object.assign({}, e10.webauthn), { credential_response: "create" === e10.webauthn.type ? iQ(e10.webauthn.credential_response) : iZ(e10.webauthn.credential_response) }) } : { code: e10.code }), { data: a2, error: o2 } = await ij(this.fetch, "POST", `${this.url}/factors/${e10.factorId}/verify`, { body: i10, headers: this.headers, jwt: null == (r10 = null == n10 ? void 0 : n10.session) ? void 0 : r10.access_token });
                return o2 ? this._returnResult({ data: null, error: o2 }) : (await this._saveSession(Object.assign({ expires_at: Math.round(Date.now() / 1e3) + a2.expires_in }, a2)), await this._notifyAllSubscribers("MFA_CHALLENGE_VERIFIED", a2), this._returnResult({ data: a2, error: o2 }));
              });
            } catch (e11) {
              if (sB(e11)) return this._returnResult({ data: null, error: e11 });
              throw e11;
            }
          };
          return null != this.lock ? this._acquireLock(this.lockAcquireTimeout, t10) : t10();
        }
        async _challenge(e10) {
          let t10 = async () => {
            try {
              return await this._useSession(async (t11) => {
                var r10;
                let { data: n10, error: s10 } = t11;
                if (s10) return this._returnResult({ data: null, error: s10 });
                let i10 = await ij(this.fetch, "POST", `${this.url}/factors/${e10.factorId}/challenge`, { body: e10, headers: this.headers, jwt: null == (r10 = null == n10 ? void 0 : n10.session) ? void 0 : r10.access_token });
                if (i10.error) return i10;
                let { data: a2 } = i10;
                if ("webauthn" !== a2.type) return { data: a2, error: null };
                switch (a2.webauthn.type) {
                  case "create":
                    return { data: Object.assign(Object.assign({}, a2), { webauthn: Object.assign(Object.assign({}, a2.webauthn), { credential_options: Object.assign(Object.assign({}, a2.webauthn.credential_options), { publicKey: iX(a2.webauthn.credential_options.publicKey) }) }) }), error: null };
                  case "request":
                    return { data: Object.assign(Object.assign({}, a2), { webauthn: Object.assign(Object.assign({}, a2.webauthn), { credential_options: Object.assign(Object.assign({}, a2.webauthn.credential_options), { publicKey: iY(a2.webauthn.credential_options.publicKey) }) }) }), error: null };
                }
              });
            } catch (e11) {
              if (sB(e11)) return this._returnResult({ data: null, error: e11 });
              throw e11;
            }
          };
          return null != this.lock ? this._acquireLock(this.lockAcquireTimeout, t10) : t10();
        }
        async _challengeAndVerify(e10) {
          let { data: t10, error: r10 } = await this._challenge({ factorId: e10.factorId });
          return r10 ? this._returnResult({ data: null, error: r10 }) : await this._verify({ factorId: e10.factorId, challengeId: t10.id, code: e10.code });
        }
        async _listFactors() {
          var e10;
          let { data: { user: t10 }, error: r10 } = await this.getUser();
          if (r10) return { data: null, error: r10 };
          let n10 = { all: [], phone: [], totp: [], webauthn: [], recovery_code: [] };
          for (let r11 of null != (e10 = null == t10 ? void 0 : t10.factors) ? e10 : []) n10.all.push(r11), "verified" === r11.status && r11.factor_type in n10 && Array.isArray(n10[r11.factor_type]) && n10[r11.factor_type].push(r11);
          return { data: n10, error: null };
        }
        async _getAuthenticatorAssuranceLevel(e10) {
          var t10, r10, n10, s10;
          if (e10) try {
            let { payload: n11 } = ic(e10), s11 = null;
            n11.aal && (s11 = n11.aal);
            let i11 = s11, { data: { user: a3 }, error: o3 } = await this.getUser(e10);
            if (o3) return this._returnResult({ data: null, error: o3 });
            (null != (r10 = null == (t10 = null == a3 ? void 0 : a3.factors) ? void 0 : t10.filter((e11) => "verified" === e11.status)) ? r10 : []).length > 0 && (i11 = "aal2");
            let l3 = n11.amr || [];
            return { data: { currentLevel: s11, nextLevel: i11, currentAuthenticationMethods: l3 }, error: null };
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: null, error: e11 });
            throw e11;
          }
          let { data: { session: i10 }, error: a2 } = await this.getSession();
          if (a2) return this._returnResult({ data: null, error: a2 });
          if (!i10) return { data: { currentLevel: null, nextLevel: null, currentAuthenticationMethods: [] }, error: null };
          let { payload: o2 } = ic(i10.access_token), l2 = null;
          o2.aal && (l2 = o2.aal);
          let c2 = l2;
          return (null != (s10 = null == (n10 = i10.user.factors) ? void 0 : n10.filter((e11) => "verified" === e11.status)) ? s10 : []).length > 0 && (c2 = "aal2"), { data: { currentLevel: l2, nextLevel: c2, currentAuthenticationMethods: o2.amr || [] }, error: null };
        }
        async _getRecoveryCodesStatus() {
          ix(this.experimental);
          try {
            return await this._useSession(async (e10) => {
              var t10;
              let { data: r10, error: n10 } = e10;
              if (n10) return this._returnResult({ data: null, error: n10 });
              let { data: s10, error: i10 } = await ij(this.fetch, "GET", `${this.url}/factors/recovery-codes`, { headers: this.headers, jwt: null == (t10 = null == r10 ? void 0 : r10.session) ? void 0 : t10.access_token });
              return i10 ? this._returnResult({ data: null, error: i10 }) : this._returnResult({ data: s10, error: null });
            });
          } catch (e10) {
            if (sB(e10)) return this._returnResult({ data: null, error: e10 });
            throw e10;
          }
        }
        async _generateRecoveryCodes(e10) {
          ix(this.experimental);
          try {
            return await this._useSession(async (t10) => {
              var r10;
              let { data: n10, error: s10 } = t10;
              if (s10) return this._returnResult({ data: null, error: s10 });
              let { data: i10, error: a2 } = await ij(this.fetch, "POST", `${this.url}/factors/recovery-codes`, { body: (null == e10 ? void 0 : e10.friendlyName) ? { friendly_name: e10.friendlyName } : void 0, headers: this.headers, jwt: null == (r10 = null == n10 ? void 0 : n10.session) ? void 0 : r10.access_token });
              return a2 ? this._returnResult({ data: null, error: a2 }) : this._returnResult({ data: i10, error: null });
            });
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: null, error: e11 });
            throw e11;
          }
        }
        async _verifyRecoveryCode(e10) {
          ix(this.experimental);
          let t10 = async () => {
            try {
              return await this._useSession(async (t11) => {
                var r10;
                let { data: n10, error: s10 } = t11;
                if (s10) return this._returnResult({ data: null, error: s10 });
                let { data: i10, error: a2 } = await ij(this.fetch, "POST", `${this.url}/factors/recovery-codes/verify`, { body: { code: e10.code }, headers: this.headers, jwt: null == (r10 = null == n10 ? void 0 : n10.session) ? void 0 : r10.access_token });
                if (a2) return this._returnResult({ data: null, error: a2 });
                let o2 = Object.assign({ expires_at: ir(i10.expires_in) }, i10);
                return await this._saveSession(o2), await this._notifyAllSubscribers("MFA_CHALLENGE_VERIFIED", o2), this._returnResult({ data: i10, error: null });
              });
            } catch (e11) {
              if (sB(e11)) return this._returnResult({ data: null, error: e11 });
              throw e11;
            }
          };
          return null != this.lock ? this._acquireLock(this.lockAcquireTimeout, t10) : t10();
        }
        async _regenerateRecoveryCodes() {
          ix(this.experimental);
          try {
            return await this._useSession(async (e10) => {
              var t10;
              let { data: r10, error: n10 } = e10;
              if (n10) return this._returnResult({ data: null, error: n10 });
              let { data: s10, error: i10 } = await ij(this.fetch, "POST", `${this.url}/factors/recovery-codes/regenerate`, { headers: this.headers, jwt: null == (t10 = null == r10 ? void 0 : r10.session) ? void 0 : t10.access_token });
              return i10 ? this._returnResult({ data: null, error: i10 }) : this._returnResult({ data: s10, error: null });
            });
          } catch (e10) {
            if (sB(e10)) return this._returnResult({ data: null, error: e10 });
            throw e10;
          }
        }
        async _unenrollRecoveryCodes() {
          ix(this.experimental);
          try {
            return await this._useSession(async (e10) => {
              var t10;
              let { data: r10, error: n10 } = e10;
              if (n10) return this._returnResult({ data: null, error: n10 });
              let { data: s10, error: i10 } = await ij(this.fetch, "DELETE", `${this.url}/factors/recovery-codes`, { headers: this.headers, jwt: null == (t10 = null == r10 ? void 0 : r10.session) ? void 0 : t10.access_token });
              return i10 ? this._returnResult({ data: null, error: i10 }) : this._returnResult({ data: s10, error: null });
            });
          } catch (e10) {
            if (sB(e10)) return this._returnResult({ data: null, error: e10 });
            throw e10;
          }
        }
        async _getAuthorizationDetails(e10) {
          try {
            return await this._useSession(async (t10) => {
              let { data: { session: r10 }, error: n10 } = t10;
              return n10 ? this._returnResult({ data: null, error: n10 }) : r10 ? await ij(this.fetch, "GET", `${this.url}/oauth/authorizations/${e10}`, { headers: this.headers, jwt: r10.access_token, xform: (e11) => ({ data: e11, error: null }) }) : this._returnResult({ data: null, error: new sV() });
            });
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: null, error: e11 });
            throw e11;
          }
        }
        async _approveAuthorization(e10, t10) {
          try {
            return await this._useSession(async (t11) => {
              let { data: { session: r10 }, error: n10 } = t11;
              if (n10) return this._returnResult({ data: null, error: n10 });
              if (!r10) return this._returnResult({ data: null, error: new sV() });
              let s10 = await ij(this.fetch, "POST", `${this.url}/oauth/authorizations/${e10}/consent`, { headers: this.headers, jwt: r10.access_token, body: { action: "approve" }, xform: (e11) => ({ data: e11, error: null }) });
              return s10.data && s10.data.redirect_url, s10;
            });
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: null, error: e11 });
            throw e11;
          }
        }
        async _denyAuthorization(e10, t10) {
          try {
            return await this._useSession(async (t11) => {
              let { data: { session: r10 }, error: n10 } = t11;
              if (n10) return this._returnResult({ data: null, error: n10 });
              if (!r10) return this._returnResult({ data: null, error: new sV() });
              let s10 = await ij(this.fetch, "POST", `${this.url}/oauth/authorizations/${e10}/consent`, { headers: this.headers, jwt: r10.access_token, body: { action: "deny" }, xform: (e11) => ({ data: e11, error: null }) });
              return s10.data && s10.data.redirect_url, s10;
            });
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: null, error: e11 });
            throw e11;
          }
        }
        async _listOAuthGrants() {
          try {
            return await this._useSession(async (e10) => {
              let { data: { session: t10 }, error: r10 } = e10;
              return r10 ? this._returnResult({ data: null, error: r10 }) : t10 ? await ij(this.fetch, "GET", `${this.url}/user/oauth/grants`, { headers: this.headers, jwt: t10.access_token, xform: (e11) => ({ data: e11, error: null }) }) : this._returnResult({ data: null, error: new sV() });
            });
          } catch (e10) {
            if (sB(e10)) return this._returnResult({ data: null, error: e10 });
            throw e10;
          }
        }
        async _revokeOAuthGrant(e10) {
          try {
            return await this._useSession(async (t10) => {
              let { data: { session: r10 }, error: n10 } = t10;
              return n10 ? this._returnResult({ data: null, error: n10 }) : r10 ? (await ij(this.fetch, "DELETE", `${this.url}/user/oauth/grants`, { headers: this.headers, jwt: r10.access_token, query: { client_id: e10.clientId }, noResolveJson: true }), { data: {}, error: null }) : this._returnResult({ data: null, error: new sV() });
            });
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: null, error: e11 });
            throw e11;
          }
        }
        async fetchJwk(e10, t10 = { keys: [] }) {
          let r10 = t10.keys.find((t11) => t11.kid === e10);
          if (r10) return r10;
          let n10 = Date.now();
          if ((r10 = this.jwks.keys.find((t11) => t11.kid === e10)) && this.jwks_cached_at + 6e5 > n10) return r10;
          let { data: s10, error: i10 } = await ij(this.fetch, "GET", `${this.url}/.well-known/jwks.json`, { headers: this.headers });
          if (i10) throw i10;
          return s10.keys && 0 !== s10.keys.length && (this.jwks = s10, this.jwks_cached_at = n10, r10 = s10.keys.find((t11) => t11.kid === e10)) ? r10 : null;
        }
        async getClaims(e10, t10 = {}) {
          try {
            let s10, i10 = e10;
            if (!i10) {
              let { data: e11, error: t11 } = await this.getSession();
              if (t11 || !e11.session) return this._returnResult({ data: null, error: t11 });
              i10 = e11.session.access_token;
            }
            let { header: a2, payload: o2, signature: l2, raw: { header: c2, payload: u2 } } = ic(i10);
            if (!(null == t10 ? void 0 : t10.allowExpired)) try {
              var r10, n10 = o2.exp;
              if (!n10) throw Error("Missing exp claim");
              if (n10 <= Math.floor(Date.now() / 1e3)) throw Error("JWT has expired");
            } catch (e11) {
              throw new s3(e11 instanceof Error ? e11.message : "JWT validation failed");
            }
            let h2 = !a2.alg || a2.alg.startsWith("HS") || !a2.kid || !("crypto" in globalThis && "subtle" in globalThis.crypto) ? null : await this.fetchJwk(a2.kid, (null == t10 ? void 0 : t10.keys) ? { keys: t10.keys } : null == t10 ? void 0 : t10.jwks);
            if (!h2) {
              let { error: e11 } = await this.getUser(i10);
              if (e11) throw e11;
              return { data: { claims: o2, header: a2, signature: l2 }, error: null };
            }
            let d2 = (function(e11) {
              switch (e11) {
                case "RS256":
                  return { name: "RSASSA-PKCS1-v1_5", hash: { name: "SHA-256" } };
                case "ES256":
                  return { name: "ECDSA", namedCurve: "P-256", hash: { name: "SHA-256" } };
                default:
                  throw Error("Invalid alg claim");
              }
            })(a2.alg), p2 = await crypto.subtle.importKey("jwk", h2, d2, true, ["verify"]);
            if (!await crypto.subtle.verify(d2, p2, l2, (r10 = `${c2}.${u2}`, s10 = [], !(function(e11, t11) {
              for (let r11 = 0; r11 < e11.length; r11 += 1) {
                let n11 = e11.charCodeAt(r11);
                if (n11 > 55295 && n11 <= 56319) {
                  let t12 = (n11 - 55296) * 1024 & 65535;
                  n11 = (e11.charCodeAt(r11 + 1) - 56320 & 65535 | t12) + 65536, r11 += 1;
                }
                !(function(e12, t12) {
                  if (e12 <= 127) return t12(e12);
                  if (e12 <= 2047) {
                    t12(192 | e12 >> 6), t12(128 | 63 & e12);
                    return;
                  }
                  if (e12 <= 65535) {
                    t12(224 | e12 >> 12), t12(128 | e12 >> 6 & 63), t12(128 | 63 & e12);
                    return;
                  }
                  if (e12 <= 1114111) {
                    t12(240 | e12 >> 18), t12(128 | e12 >> 12 & 63), t12(128 | e12 >> 6 & 63), t12(128 | 63 & e12);
                    return;
                  }
                  throw Error(`Unrecognized Unicode codepoint: ${e12.toString(16)}`);
                })(n11, t11);
              }
            })(r10, (e11) => s10.push(e11)), new Uint8Array(s10)))) throw new s3("Invalid JWT signature");
            return { data: { claims: o2, header: a2, signature: l2 }, error: null };
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: null, error: e11 });
            throw e11;
          }
        }
        async signInWithPasskey(e10) {
          var t10, r10, n10, s10;
          try {
            1;
            return this._returnResult({ data: null, error: new sG("Browser does not support WebAuthn", null) });
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: null, error: e11 });
            throw e11;
          }
        }
        async registerPasskey(e10) {
          var t10, r10;
          try {
            1;
            return this._returnResult({ data: null, error: new sG("Browser does not support WebAuthn", null) });
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: null, error: e11 });
            throw e11;
          }
        }
        async _startPasskeyRegistration() {
          try {
            return await this._useSession(async (e10) => {
              let { data: { session: t10 }, error: r10 } = e10;
              if (r10) return this._returnResult({ data: null, error: r10 });
              if (!t10) return this._returnResult({ data: null, error: new sV() });
              let { data: n10, error: s10 } = await ij(this.fetch, "POST", `${this.url}/passkeys/registration/options`, { headers: this.headers, jwt: t10.access_token, body: {} });
              return s10 ? this._returnResult({ data: null, error: s10 }) : this._returnResult({ data: n10, error: null });
            });
          } catch (e10) {
            if (sB(e10)) return this._returnResult({ data: null, error: e10 });
            throw e10;
          }
        }
        async _verifyPasskeyRegistration(e10) {
          try {
            return await this._useSession(async (t10) => {
              let { data: { session: r10 }, error: n10 } = t10;
              if (n10) return this._returnResult({ data: null, error: n10 });
              if (!r10) return this._returnResult({ data: null, error: new sV() });
              let { data: s10, error: i10 } = await ij(this.fetch, "POST", `${this.url}/passkeys/registration/verify`, { headers: this.headers, jwt: r10.access_token, body: { challenge_id: e10.challengeId, credential: e10.credential } });
              return i10 ? this._returnResult({ data: null, error: i10 }) : this._returnResult({ data: s10, error: null });
            });
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: null, error: e11 });
            throw e11;
          }
        }
        async _startPasskeyAuthentication(e10) {
          var t10;
          try {
            let { data: r10, error: n10 } = await ij(this.fetch, "POST", `${this.url}/passkeys/authentication/options`, { headers: this.headers, body: { gotrue_meta_security: { captcha_token: null == (t10 = null == e10 ? void 0 : e10.options) ? void 0 : t10.captchaToken } } });
            if (n10) return this._returnResult({ data: null, error: n10 });
            return this._returnResult({ data: r10, error: null });
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: null, error: e11 });
            throw e11;
          }
        }
        async _verifyPasskeyAuthentication(e10) {
          try {
            let { data: t10, error: r10 } = await ij(this.fetch, "POST", `${this.url}/passkeys/authentication/verify`, { headers: this.headers, body: { challenge_id: e10.challengeId, credential: e10.credential }, xform: iL });
            if (r10) return this._returnResult({ data: null, error: r10 });
            return t10.session && (await this._saveSession(t10.session), await this._notifyAllSubscribers("SIGNED_IN", t10.session)), this._returnResult({ data: t10, error: null });
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: null, error: e11 });
            throw e11;
          }
        }
        async _listPasskeys() {
          try {
            return await this._useSession(async (e10) => {
              let { data: { session: t10 }, error: r10 } = e10;
              if (r10) return this._returnResult({ data: null, error: r10 });
              if (!t10) return this._returnResult({ data: null, error: new sV() });
              let { data: n10, error: s10 } = await ij(this.fetch, "GET", `${this.url}/passkeys`, { headers: this.headers, jwt: t10.access_token, xform: (e11) => ({ data: e11, error: null }) });
              return s10 ? this._returnResult({ data: null, error: s10 }) : this._returnResult({ data: n10, error: null });
            });
          } catch (e10) {
            if (sB(e10)) return this._returnResult({ data: null, error: e10 });
            throw e10;
          }
        }
        async _updatePasskey(e10) {
          try {
            return await this._useSession(async (t10) => {
              let { data: { session: r10 }, error: n10 } = t10;
              if (n10) return this._returnResult({ data: null, error: n10 });
              if (!r10) return this._returnResult({ data: null, error: new sV() });
              let { data: s10, error: i10 } = await ij(this.fetch, "PATCH", `${this.url}/passkeys/${e10.passkeyId}`, { headers: this.headers, jwt: r10.access_token, body: { friendly_name: e10.friendlyName } });
              return i10 ? this._returnResult({ data: null, error: i10 }) : this._returnResult({ data: s10, error: null });
            });
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: null, error: e11 });
            throw e11;
          }
        }
        async _deletePasskey(e10) {
          try {
            return await this._useSession(async (t10) => {
              let { data: { session: r10 }, error: n10 } = t10;
              if (n10) return this._returnResult({ data: null, error: n10 });
              if (!r10) return this._returnResult({ data: null, error: new sV() });
              let { error: s10 } = await ij(this.fetch, "DELETE", `${this.url}/passkeys/${e10.passkeyId}`, { headers: this.headers, jwt: r10.access_token, noResolveJson: true });
              return s10 ? this._returnResult({ data: null, error: s10 }) : this._returnResult({ data: null, error: null });
            });
          } catch (e11) {
            if (sB(e11)) return this._returnResult({ data: null, error: e11 });
            throw e11;
          }
        }
      }
      ae.nextInstanceID = {};
      let at = ae, ar = "";
      if ("u" > typeof Deno) ar = "deno", s = null == (eE = Deno.version) ? void 0 : eE.deno;
      else if ("u" > typeof document) ar = "web";
      else if ("u" > typeof navigator && "ReactNative" === navigator.product) ar = "react-native";
      else {
        ar = "node";
        let e10 = globalThis.process;
        s = null == e10 || null == (ek = e10.version) ? void 0 : ek.replace(/^v/, "");
      }
      let an = [`runtime=${ar}`];
      s && an.push(`runtime-version=${s}`);
      let as = { headers: { "X-Client-Info": `supabase-js/2.119.0; ${an.join("; ")}` } }, ai = { schema: "public" }, aa = { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true, flowType: "implicit" }, ao = {}, al = { enabled: false, respectSamplingDecision: true };
      function ac(e10) {
        return (ac = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(e11) {
          return typeof e11;
        } : function(e11) {
          return e11 && "function" == typeof Symbol && e11.constructor === Symbol && e11 !== Symbol.prototype ? "symbol" : typeof e11;
        })(e10);
      }
      function au(e10, t10) {
        var r10 = Object.keys(e10);
        if (Object.getOwnPropertySymbols) {
          var n10 = Object.getOwnPropertySymbols(e10);
          t10 && (n10 = n10.filter(function(t11) {
            return Object.getOwnPropertyDescriptor(e10, t11).enumerable;
          })), r10.push.apply(r10, n10);
        }
        return r10;
      }
      function ah(e10) {
        for (var t10 = 1; t10 < arguments.length; t10++) {
          var r10 = null != arguments[t10] ? arguments[t10] : {};
          t10 % 2 ? au(Object(r10), true).forEach(function(t11) {
            !(function(e11, t12, r11) {
              var n10;
              (n10 = (function(e12, t13) {
                if ("object" != ac(e12) || !e12) return e12;
                var r12 = e12[Symbol.toPrimitive];
                if (void 0 !== r12) {
                  var n11 = r12.call(e12, t13 || "default");
                  if ("object" != ac(n11)) return n11;
                  throw TypeError("@@toPrimitive must return a primitive value.");
                }
                return ("string" === t13 ? String : Number)(e12);
              })(t12, "string"), (t12 = "symbol" == ac(n10) ? n10 : n10 + "") in e11) ? Object.defineProperty(e11, t12, { value: r11, enumerable: true, configurable: true, writable: true }) : e11[t12] = r11;
            })(e10, t11, r10[t11]);
          }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e10, Object.getOwnPropertyDescriptors(r10)) : au(Object(r10)).forEach(function(t11) {
            Object.defineProperty(e10, t11, Object.getOwnPropertyDescriptor(r10, t11));
          });
        }
        return e10;
      }
      let ad = (e10) => e10 ? (...t10) => e10(...t10) : (...e11) => fetch(...e11), ap = (e10) => e10.startsWith("sb_publishable_") || e10.startsWith("sb_secret_"), af = /* @__PURE__ */ new Set(), ag = (e10, t10, r10, n10, s10, i10) => {
        let a2 = ad(n10), o2 = Headers, l2 = (null == s10 ? void 0 : s10.enabled) === true, c2 = (null == s10 ? void 0 : s10.respectSamplingDecision) !== false, u2 = l2 ? (function(e11) {
          let t11 = [];
          try {
            let r11 = new URL(e11);
            t11.push(r11.hostname);
          } catch (e12) {
          }
          return t11.push("*.supabase.co", "*.supabase.in"), t11.push("localhost", "127.0.0.1", "[::1]"), t11;
        })(t10) : null, h2 = !((null == i10 ? void 0 : i10.omitApiKeyAsBearer) && ap(e10));
        return async (t11, n11) => {
          let s11 = await r10(), i11 = new o2(null == n11 ? void 0 : n11.headers);
          if (i11.has("apikey") || i11.set("apikey", e10), !i11.has("Authorization")) {
            let t12 = null != s11 ? s11 : h2 ? e10 : null;
            t12 && i11.set("Authorization", `Bearer ${t12}`);
          }
          if (u2) {
            let e11 = (function(e12, t12, r11) {
              let n12 = globalThis[rG];
              if (!n12) return am || (am = true, console.warn("@supabase/supabase-js: tracePropagation is enabled but the tracing runtime is not loaded, so trace headers will not be attached. Add `import '@supabase/supabase-js/tracing'` at your application entry point (requires the OpenTelemetry API package to be installed). The CDN/UMD build does not support trace propagation.")), null;
              if (!(function(e13, t13) {
                let r12;
                if (!e13 || !t13 || 0 === t13.length) return false;
                if (e13 instanceof URL) r12 = e13;
                else try {
                  r12 = new URL(e13);
                } catch (e14) {
                  return false;
                }
                for (let e14 of t13) try {
                  if ("string" == typeof e14) {
                    if ((function(e15, t14) {
                      if (t14 === e15) return true;
                      if (t14.startsWith("*.")) {
                        let r13 = t14.slice(2);
                        if (e15.endsWith(r13) && (e15 === r13 || e15.endsWith("." + r13))) return true;
                      }
                      return false;
                    })(r12.hostname, e14)) return true;
                  } else if (e14 instanceof RegExp) {
                    if (e14.test(r12.hostname)) return true;
                  } else if ("function" == typeof e14 && e14(r12)) return true;
                } catch (e15) {
                  continue;
                }
                return false;
              })("string" == typeof e12 || e12 instanceof URL ? e12 : e12.url, t12)) return null;
              let s12 = n12();
              if (!s12 || !s12.traceparent) {
                var i12;
                if ((null == s12 || null == (i12 = s12.carrierKeys) ? void 0 : i12.length) && !ay) {
                  ay = true;
                  let e13 = s12.carrierKeys.includes("sentry-trace") ? " Sentry detected: set `propagateTraceparent: true` in Sentry.init() to emit it." : " Configure your tracing SDK to emit W3C trace context on outgoing requests.";
                  console.warn(`@supabase/supabase-js: tracePropagation is enabled and a tracing SDK is active, but its propagator wrote [${s12.carrierKeys.join(", ")}] and no W3C traceparent header, so trace headers will not be attached.` + e13);
                }
                return null;
              }
              if (r11) {
                let e13 = (function(e14) {
                  if (!e14 || "string" != typeof e14) return null;
                  let t13 = e14.split("-");
                  if (4 !== t13.length) return null;
                  let [r12, n13, s13, i13] = t13;
                  if (2 !== r12.length || 32 !== n13.length || 16 !== s13.length || 2 !== i13.length) return null;
                  let a3 = /^[0-9a-f]+$/i;
                  return a3.test(r12) && a3.test(n13) && a3.test(s13) && a3.test(i13) && "00000000000000000000000000000000" !== n13 && "0000000000000000" !== s13 ? { version: r12, traceId: n13, parentId: s13, traceFlags: i13, isSampled: (1 & parseInt(i13, 16)) == 1 } : null;
                })(s12.traceparent);
                if (e13 && !e13.isSampled) return { traceparent: s12.traceparent };
              }
              return s12;
            })(t11, u2, c2);
            e11 && (e11.traceparent && !i11.has("traceparent") && i11.set("traceparent", e11.traceparent), e11.tracestate && !i11.has("tracestate") && i11.set("tracestate", e11.tracestate), e11.baggage && !i11.has("baggage") && i11.set("baggage", e11.baggage));
          }
          return a2(t11, ah(ah({}, n11), {}, { headers: i11 }));
        };
      }, am = false, ay = false;
      function ab(e10) {
        return "boolean" == typeof e10 ? { enabled: e10 } : e10;
      }
      let av = false;
      var aw = class extends at {
        constructor(e10) {
          super(e10);
        }
      }, a_ = class {
        constructor(e10, t10, r10) {
          var n10, s10, i10;
          this.supabaseUrl = e10, this.supabaseKey = t10;
          let a2 = (function(e11) {
            let t11 = null == e11 ? void 0 : e11.trim();
            if (!t11) throw Error("supabaseUrl is required.");
            if (!t11.match(/^https?:\/\//i)) throw Error("Invalid supabaseUrl: Must be a valid HTTP or HTTPS URL.");
            try {
              return new URL(t11.endsWith("/") ? t11 : t11 + "/");
            } catch (e12) {
              throw Error("Invalid supabaseUrl: Provided URL is malformed.");
            }
          })(e10);
          if (!t10) throw Error("supabaseKey is required.");
          ((e11) => {
            var t11, r11;
            if (!e11.startsWith("sb_") || ap(e11) || e11.startsWith("sb_temp_")) return;
            let n11 = null != (t11 = null == (r11 = e11.match(/^sb_[a-zA-Z0-9]+_/)) ? void 0 : r11[0]) ? t11 : "unknown";
            af.has(n11) || (af.add(n11), console.warn("@supabase/supabase-js: Unrecognized Supabase API key format. The client will proceed and send this key as-is; if you see authentication errors you may need to upgrade @supabase/supabase-js to a version that recognizes this key type."));
          })(t10), av || "object" == typeof r10 && null !== r10 && "schema" in r10 && void 0 !== r10.schema && (av = true, console.warn(`@supabase/supabase-js: The "schema" option must be nested under "db", e.g. createClient(url, key, { db: { schema: 'myschema' } }). A top-level "schema" is ignored and queries go to the default schema.`)), this.realtimeUrl = new URL("realtime/v1", a2), this.realtimeUrl.protocol = this.realtimeUrl.protocol.replace("http", "ws"), this.authUrl = new URL("auth/v1", a2), this.storageUrl = new URL("storage/v1", a2), this.functionsUrl = new URL("functions/v1", a2);
          let o2 = `sb-${a2.hostname.split(".")[0]}-auth-token`, l2 = (function(e11, t11) {
            var r11, n11, s11, i11, a3, o3;
            let { db: l3, auth: c2, realtime: u2, global: h2 } = e11, { db: d2, auth: p2, realtime: f2, global: g2 } = t11, m2 = ab(e11.tracePropagation), y2 = ab(t11.tracePropagation), b2 = { db: ah(ah({}, d2), l3), auth: ah(ah({}, p2), c2), realtime: ah(ah({}, f2), u2), storage: {}, global: ah(ah(ah({}, g2), h2), {}, { headers: ah(ah({}, null != (r11 = null == g2 ? void 0 : g2.headers) ? r11 : {}), null != (n11 = null == h2 ? void 0 : h2.headers) ? n11 : {}) }), tracePropagation: { enabled: null != (s11 = null != (i11 = null == m2 ? void 0 : m2.enabled) ? i11 : null == y2 ? void 0 : y2.enabled) && s11, respectSamplingDecision: null == (a3 = null != (o3 = null == m2 ? void 0 : m2.respectSamplingDecision) ? o3 : null == y2 ? void 0 : y2.respectSamplingDecision) || a3 }, accessToken: async () => "" };
            return e11.accessToken ? b2.accessToken = e11.accessToken : delete b2.accessToken, b2;
          })(null != r10 ? r10 : {}, { db: ai, realtime: ao, auth: ah(ah({}, aa), {}, { storageKey: o2 }), global: as, tracePropagation: al });
          this.settings = l2, this.storageKey = null != (n10 = l2.auth.storageKey) ? n10 : "", this.headers = null != (s10 = l2.global.headers) ? s10 : {}, l2.accessToken ? (this.accessToken = l2.accessToken, this.auth = new Proxy({}, { get: (e11, t11) => {
            throw Error(`@supabase/supabase-js: Supabase Client is configured with the accessToken option, accessing supabase.auth.${String(t11)} is not possible`);
          } })) : this.auth = this._initSupabaseAuthClient(null != (i10 = l2.auth) ? i10 : {}, this.headers, l2.global.fetch), this.fetch = ag(t10, e10, this._getSessionToken.bind(this), l2.global.fetch, l2.tracePropagation), this.functionsFetch = ag(t10, e10, this._getSessionToken.bind(this), l2.global.fetch, l2.tracePropagation, { omitApiKeyAsBearer: true }), this.realtime = this._initRealtimeClient(ah({ headers: this.headers, accessToken: this._getAccessToken.bind(this), fetch: this.fetch }, l2.realtime)), this.accessToken && Promise.resolve(this.accessToken()).then((e11) => this.realtime.setAuth(e11)).catch((e11) => console.warn("Failed to set initial Realtime auth token:", e11)), this.rest = new nt(new URL("rest/v1", a2).href, { headers: this.headers, schema: l2.db.schema, fetch: ad(l2.global.fetch), wrapFetch: (r11) => ag(t10, e10, this._getSessionToken.bind(this), r11, l2.tracePropagation), timeout: l2.db.timeout, urlLengthLimit: l2.db.urlLengthLimit, retry: l2.db.retry }), this.storage = new sI(this.storageUrl.href, this.headers, this.fetch, null == r10 ? void 0 : r10.storage), l2.accessToken || this._listenForAuthEvents();
        }
        get functions() {
          return new rJ(this.functionsUrl.href, { headers: this.headers, customFetch: this.functionsFetch });
        }
        from(e10, t10) {
          return this.rest.from(e10, t10);
        }
        schema(e10) {
          return this.rest.schema(e10);
        }
        getOpenApiSpec() {
          return this.rest.getOpenApiSpec();
        }
        rpc(e10, t10 = {}, r10 = { head: false, get: false, count: void 0 }) {
          return this.rest.rpc(e10, t10, r10);
        }
        channel(e10, t10 = { config: {} }) {
          return this.realtime.channel(e10, t10);
        }
        getChannels() {
          return this.realtime.getChannels();
        }
        removeChannel(e10) {
          return this.realtime.removeChannel(e10);
        }
        removeAllChannels() {
          return this.realtime.removeAllChannels();
        }
        async _getSessionToken() {
          var e10, t10;
          if (this.accessToken) return await this.accessToken();
          let { data: r10 } = await this.auth.getSession();
          return null != (e10 = null == (t10 = r10.session) ? void 0 : t10.access_token) ? e10 : null;
        }
        async _getAccessToken() {
          var e10;
          return null != (e10 = await this._getSessionToken()) ? e10 : this.supabaseKey;
        }
        _initSupabaseAuthClient({ autoRefreshToken: e10, persistSession: t10, detectSessionInUrl: r10, storage: n10, userStorage: s10, storageKey: i10, flowType: a2, lock: o2, debug: l2, throwOnError: c2, experimental: u2, lockAcquireTimeout: h2, skipAutoInitialize: d2 }, p2, f2) {
          let g2 = { Authorization: `Bearer ${this.supabaseKey}`, apikey: `${this.supabaseKey}` };
          return new aw({ url: this.authUrl.href, headers: ah(ah({}, g2), p2), storageKey: i10, autoRefreshToken: e10, persistSession: t10, detectSessionInUrl: r10, storage: n10, userStorage: s10, flowType: a2, lock: o2, debug: l2, throwOnError: c2, experimental: u2, fetch: f2, lockAcquireTimeout: h2, skipAutoInitialize: d2, hasCustomAuthorizationHeader: Object.keys(this.headers).some((e11) => "authorization" === e11.toLowerCase()) });
        }
        _initRealtimeClient(e10) {
          return new nQ(this.realtimeUrl.href, ah(ah({}, e10), {}, { params: ah(ah({}, { apikey: this.supabaseKey }), null == e10 ? void 0 : e10.params) }));
        }
        _listenForAuthEvents() {
          return this.auth.onAuthStateChange((e10, t10) => {
            this._handleTokenChanged(e10, "CLIENT", null == t10 ? void 0 : t10.access_token);
          });
        }
        _handleTokenChanged(e10, t10, r10) {
          ("TOKEN_REFRESHED" === e10 || "SIGNED_IN" === e10 || "INITIAL_SESSION" === e10) && this.changedAccessToken !== r10 ? (this.changedAccessToken = r10, this.realtime.setAuth(r10)) : "SIGNED_OUT" === e10 && (this.realtime.setAuth(), "STORAGE" == t10 && this.auth.signOut(), this.changedAccessToken = void 0);
        }
      };
      (function() {
        if (void 0 !== globalThis.Deno) return false;
        let e10 = globalThis.process;
        if (!e10) return false;
        let t10 = e10.version;
        if (null == t10) return false;
        let r10 = t10.match(/^v(\d+)\./);
        return !!r10 && 20 >= parseInt(r10[1], 10);
      })() && console.warn("\u26A0\uFE0F  Node.js 20 and below are deprecated and will no longer be supported in future versions of @supabase/supabase-js. Please upgrade to Node.js 22 or later. For more information, visit: https://github.com/orgs/supabase/discussions/45715");
      var aS = e.i(9933);
      let aE = { path: "/", sameSite: "lax", httpOnly: false, maxAge: 3456e4 }, ak = /^(.*)[.](0|[1-9][0-9]*)$/;
      function aT(e10, t10) {
        if (e10 === t10) return true;
        let r10 = e10.match(ak);
        return !!r10 && r10[1] === t10;
      }
      function aR(e10, t10, r10) {
        let n10 = r10 ?? 3180, s10 = encodeURIComponent(t10);
        if (s10.length <= n10) return [{ name: e10, value: t10 }];
        let i10 = [];
        for (; s10.length > 0; ) {
          let e11 = s10.slice(0, n10), t11 = e11.lastIndexOf("%");
          t11 > n10 - 3 && (e11 = e11.slice(0, t11));
          let r11 = "";
          for (; e11.length > 0; ) try {
            r11 = decodeURIComponent(e11);
            break;
          } catch (t12) {
            if (t12 instanceof URIError && "%" === e11.at(-3) && e11.length > 3) e11 = e11.slice(0, e11.length - 3);
            else throw t12;
          }
          i10.push(r11), s10 = s10.slice(e11.length);
        }
        return i10.map((t11, r11) => ({ name: `${e10}.${r11}`, value: t11 }));
      }
      async function aP(e10, t10) {
        let r10 = await t10(e10);
        if (r10) return r10;
        let n10 = [];
        for (let r11 = 0; ; r11++) {
          let s10 = `${e10}.${r11}`, i10 = await t10(s10);
          if (!i10) break;
          n10.push(i10);
        }
        return n10.length > 0 ? n10.join("") : null;
      }
      aS.parse, aS.serialize;
      let ax = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_".split(""), aA = " 	\n\r=".split(""), aO = (() => {
        let e10 = Array(128);
        for (let t10 = 0; t10 < e10.length; t10 += 1) e10[t10] = -1;
        for (let t10 = 0; t10 < aA.length; t10 += 1) e10[aA[t10].charCodeAt(0)] = -2;
        for (let t10 = 0; t10 < ax.length; t10 += 1) e10[ax[t10].charCodeAt(0)] = t10;
        return e10;
      })();
      function aC(e10) {
        let t10 = [], r10 = 0, n10 = 0;
        if ((function(e11, t11) {
          for (let r11 = 0; r11 < e11.length; r11 += 1) {
            let n11 = e11.charCodeAt(r11);
            if (n11 > 55295 && n11 <= 56319) {
              let t12 = (n11 - 55296) * 1024 & 65535;
              n11 = (e11.charCodeAt(r11 + 1) - 56320 & 65535 | t12) + 65536, r11 += 1;
            }
            !(function(e12, t12) {
              if (e12 <= 127) return t12(e12);
              if (e12 <= 2047) {
                t12(192 | e12 >> 6), t12(128 | 63 & e12);
                return;
              }
              if (e12 <= 65535) {
                t12(224 | e12 >> 12), t12(128 | e12 >> 6 & 63), t12(128 | 63 & e12);
                return;
              }
              if (e12 <= 1114111) {
                t12(240 | e12 >> 18), t12(128 | e12 >> 12 & 63), t12(128 | e12 >> 6 & 63), t12(128 | 63 & e12);
                return;
              }
              throw Error(`Unrecognized Unicode codepoint: ${e12.toString(16)}`);
            })(n11, t11);
          }
        })(e10, (e11) => {
          for (r10 = r10 << 8 | e11, n10 += 8; n10 >= 6; ) {
            let e12 = r10 >> n10 - 6 & 63;
            t10.push(ax[e12]), n10 -= 6;
          }
        }), n10 > 0) for (r10 <<= 6 - n10, n10 = 6; n10 >= 6; ) {
          let e11 = r10 >> n10 - 6 & 63;
          t10.push(ax[e11]), n10 -= 6;
        }
        return t10.join("");
      }
      let aI = "base64-", aN = /-flow-[A-Za-z0-9_-]{8,64}-code-verifier$/;
      function aj(e10) {
        let t10;
        if (!e10.startsWith(aI)) return e10;
        try {
          t10 = (function(e11) {
            let t11 = [], r10 = (e12) => {
              t11.push(String.fromCodePoint(e12));
            }, n10 = { utf8seq: 0, codepoint: 0 }, s10 = 0, i10 = 0;
            for (let t12 = 0; t12 < e11.length; t12 += 1) {
              let a2 = aO[e11.charCodeAt(t12)];
              if (a2 > -1) for (s10 = s10 << 6 | a2, i10 += 6; i10 >= 8; ) (function(e12, t13, r11) {
                if (0 === t13.utf8seq) {
                  if (e12 <= 127) return r11(e12);
                  for (let r12 = 1; r12 < 6; r12 += 1) if ((e12 >> 7 - r12 & 1) == 0) {
                    t13.utf8seq = r12;
                    break;
                  }
                  if (2 === t13.utf8seq) t13.codepoint = 31 & e12;
                  else if (3 === t13.utf8seq) t13.codepoint = 15 & e12;
                  else if (4 === t13.utf8seq) t13.codepoint = 7 & e12;
                  else throw Error("Invalid UTF-8 sequence");
                  t13.utf8seq -= 1;
                } else if (t13.utf8seq > 0) {
                  if (e12 <= 127) throw Error("Invalid UTF-8 sequence");
                  t13.codepoint = t13.codepoint << 6 | 63 & e12, t13.utf8seq -= 1, 0 === t13.utf8seq && r11(t13.codepoint);
                }
              })(s10 >> i10 - 8 & 255, n10, r10), i10 -= 8;
              else if (-2 === a2) continue;
              else throw Error(`Invalid Base64-URL character "${e11.at(t12)}" at position ${t12}`);
            }
            return t11.join("");
          })(e10.substring(aI.length));
        } catch (e11) {
          return console.warn("@supabase/ssr: could not base64url-decode chunked cookie value, treating as absent. Cookie chunks may have been written partially across responses.", e11), null;
        }
        try {
          JSON.parse(t10);
        } catch {
          return console.warn("@supabase/ssr: chunked cookie decoded to invalid JSON, treating as absent. This usually indicates that cookie chunks from different writes were combined (e.g. response committed before all Set-Cookie headers were sent)."), null;
        }
        return t10;
      }
      async function a$({ getAll: e10, setAll: t10, setItems: r10, removedItems: n10 }, s10) {
        let i10 = s10.cookieEncoding, a2 = s10.cookieOptions ?? null, o2 = await e10([...r10 ? Object.keys(r10) : [], ...n10 ? Object.keys(n10) : []]), l2 = o2?.map(({ name: e11 }) => e11) || [], c2 = new Map(o2?.map(({ name: e11, value: t11 }) => [e11, t11]) || []), u2 = Object.keys(n10).flatMap((e11) => l2.filter((t11) => aT(t11, e11))), h2 = Object.keys(r10).flatMap((e11) => {
          let t11 = new Set(l2.filter((t12) => aT(t12, e11))), n11 = r10[e11];
          "base64url" === i10 && (n11 = aI + aC(n11));
          let s11 = aR(e11, n11);
          return s11.forEach((e12) => {
            t11.delete(e12.name);
          }), u2.push(...t11), s11;
        }).filter(({ name: e11, value: t11 }) => c2.get(e11) !== t11), d2 = u2.filter((e11) => c2.has(e11)), p2 = { ...aE, ...a2, maxAge: 0 }, f2 = { ...aE, ...a2, maxAge: aE.maxAge };
        delete p2.name, delete f2.name;
        let g2 = p2.domain && d2.length > 0 ? (() => {
          let { domain: e11, ...t11 } = p2;
          return t11;
        })() : null;
        (0 !== d2.length || 0 !== h2.length) && await t10([...g2 ? d2.map((e11) => ({ name: e11, value: "", options: g2 })) : [], ...d2.map((e11) => ({ name: e11, value: "", options: p2 })), ...h2.map(({ name: e11, value: t11 }) => ({ name: e11, value: t11, options: f2 }))], { "Cache-Control": "private, no-cache, no-store, must-revalidate, max-age=0", Expires: "0", Pragma: "no-cache" });
      }
      let aL = /* @__PURE__ */ new Set(), aD = false, aU = ["@supabase/auth-helpers-nextjs", "@supabase/auth-helpers-react", "@supabase/auth-helpers-remix", "@supabase/auth-helpers-sveltekit"];
      var aM = e.i(55207);
      let aq = ["/p", "/s", "/cal"], aB = ["/auth/sign-in", "/auth/sign-up", "/auth/forgot-password"], aF = (e10, t10) => e10 === t10 || e10.startsWith(`${t10}/`);
      async function aH(e10) {
        let { pathname: t10 } = e10.nextUrl;
        if (aq.some((e11) => aF(t10, e11))) return aM.NextResponse.next();
        let r10 = aF(t10, "/auth"), n10 = aM.NextResponse.next({ request: e10 }), s10 = (function(e11, t11, r11) {
          var n11;
          if (!(function() {
            if (aD || "u" < typeof process || !process.env?.npm_package_name) return;
            let e12 = process.env.npm_package_name;
            aU.includes(e12) && (aD = true, console.warn(`
\u2554\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2557
\u2551 \u26A0\uFE0F  IMPORTANT: Package Consolidation Notice                                \u2551
\u2551                                                                            \u2551
\u2551 The ${e12.padEnd(35)} package name is deprecated.  \u2551
\u2551                                                                            \u2551
\u2551 You are now using @supabase/ssr - a unified solution for all frameworks.  \u2551
\u2551                                                                            \u2551
\u2551 The auth-helpers packages have been consolidated into @supabase/ssr       \u2551
\u2551 to provide better maintenance and consistent APIs across frameworks.      \u2551
\u2551                                                                            \u2551
\u2551 Please update your package.json to use @supabase/ssr directly:            \u2551
\u2551   npm uninstall ${e12.padEnd(42)} \u2551
\u2551   npm install @supabase/ssr                                               \u2551
\u2551                                                                            \u2551
\u2551 For more information, visit:                                              \u2551
\u2551 https://supabase.com/docs/guides/auth/server-side                         \u2551
\u255A\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u255D
    `));
          })(), !e11 || !t11) throw Error(`Your project's URL and Key are required to create a Supabase client!

Check your Supabase project's API settings to find these values

https://supabase.com/dashboard/project/_/settings/api`);
          r11?.auth?.storage && (n11 = "@supabase/ssr: createServerClient always manages the session via cookies, so the `auth.storage` option you passed is ignored. If you want to source the session from somewhere other than the request cookies, use @supabase/supabase-js's createClient directly with your own `storage` instead.", aL.has(n11) || (aL.add(n11), console.warn(n11)));
          let { storage: s11, getAll: i11, setAll: a3, setItems: o2, removedItems: l2 } = (function(e12, t12) {
            let r12, n12, s12 = e12.cookies && ("get" in e12.cookies || "getAll" in e12.cookies) ? e12.cookies : null, i12 = e12.cookieEncoding, a4 = {}, o3 = {};
            if (s12) if ("get" in s12) {
              let e13 = async (e14) => {
                let t13 = e14.flatMap((e15) => [e15, ...Array.from({ length: 5 }).map((t14, r14) => `${e15}.${r14}`)]), r13 = [];
                for (let e15 = 0; e15 < t13.length; e15 += 1) {
                  let n13 = await s12.get(t13[e15]);
                  (n13 || "string" == typeof n13) && r13.push({ name: t13[e15], value: n13 });
                }
                return r13;
              };
              if (r12 = async (t13) => await e13(t13), "set" in s12 && "remove" in s12) n12 = async (e14) => {
                for (let t13 = 0; t13 < e14.length; t13 += 1) {
                  let { name: r13, value: n13, options: i13 } = e14[t13];
                  n13 ? await s12.set(r13, n13, i13) : await s12.remove(r13, i13);
                }
              };
              else if (t12) n12 = async () => {
                console.warn("@supabase/ssr: createServerClient was configured without set and remove cookie methods, but the client needs to set cookies. This can lead to issues such as random logouts, early session termination or increased token refresh requests. If in NextJS, check your middleware.ts file, route handlers and server actions for correctness. Consider switching to the getAll and setAll cookie methods instead of get, set and remove which are deprecated and can be difficult to use correctly.");
              };
              else throw Error("@supabase/ssr: createBrowserClient requires configuring a getAll and setAll cookie method (deprecated: alternatively both get, set and remove can be used)");
            } else if ("getAll" in s12) if (r12 = async () => await s12.getAll(), "setAll" in s12) n12 = s12.setAll;
            else if (t12) n12 = async () => {
              console.warn("@supabase/ssr: createServerClient was configured without the setAll cookie method, but the client needs to set cookies. This can lead to issues such as random logouts, early session termination or increased token refresh requests. If in NextJS, check your middleware.ts file, route handlers and server actions for correctness.");
            };
            else throw Error("@supabase/ssr: createBrowserClient requires configuring both getAll and setAll cookie methods (deprecated: alternatively both get, set and remove can be used)");
            else throw Error(`@supabase/ssr: ${t12 ? "createServerClient" : "createBrowserClient"} requires configuring getAll and setAll cookie methods (deprecated: alternatively use get, set and remove).`);
            else if (t12 || 1) if (t12) throw Error("@supabase/ssr: createServerClient must be initialized with cookie options that specify getAll and setAll functions (deprecated, not recommended: alternatively use get, set and remove)");
            else r12 = () => [], n12 = () => {
              throw Error("@supabase/ssr: createBrowserClient in non-browser runtimes (including Next.js pre-rendering mode) was not initialized cookie options that specify getAll and setAll functions (deprecated: alternatively use get, set and remove), but they were needed");
            };
            else r12 = () => {
              let e13;
              return Object.keys(e13 = (0, aS.parse)(document.cookie)).map((t13) => ({ name: t13, value: e13[t13] ?? "" }));
            }, n12 = (e13) => {
              e13.forEach(({ name: e14, value: t13, options: r13 }) => {
                document.cookie = (0, aS.serialize)(e14, t13, r13);
              });
            };
            if (!t12) return { getAll: r12, setAll: n12, setItems: a4, removedItems: o3, storage: { isServer: false, getItem: async (e13) => {
              let t13 = await r12([e13]), n13 = await aP(e13, async (e14) => {
                let r13 = t13?.find(({ name: t14 }) => t14 === e14) || null;
                return r13 ? r13.value : null;
              });
              return n13 ? aj(n13) : null;
            }, setItem: async (t13, s13) => {
              let a5 = await r12([t13]), o4 = new Set((a5?.map(({ name: e13 }) => e13) || []).filter((e13) => aT(e13, t13))), l4 = s13;
              "base64url" === i12 && (l4 = aI + aC(s13));
              let c4 = aR(t13, l4);
              c4.forEach(({ name: e13 }) => {
                o4.delete(e13);
              });
              let u2 = { ...aE, ...e12?.cookieOptions, maxAge: 0 }, h2 = { ...aE, ...e12?.cookieOptions, maxAge: aE.maxAge };
              delete u2.name, delete h2.name;
              let d2 = u2.domain ? (() => {
                let { domain: e13, ...t14 } = u2;
                return t14;
              })() : null, p2 = [...d2 ? [...o4].map((e13) => ({ name: e13, value: "", options: d2 })) : [], ...[...o4].map((e13) => ({ name: e13, value: "", options: u2 })), ...c4.map(({ name: e13, value: t14 }) => ({ name: e13, value: t14, options: h2 }))];
              p2.length > 0 && await n12(p2, {});
            }, removeItem: async (t13) => {
              let s13 = await r12([t13]), i13 = (s13?.map(({ name: e13 }) => e13) || []).filter((e13) => aT(e13, t13));
              if (0 === i13.length) return;
              let a5 = { ...aE, ...e12?.cookieOptions, maxAge: 0 };
              delete a5.name;
              let o4 = a5.domain ? (() => {
                let { domain: e13, ...t14 } = a5;
                return t14;
              })() : null, l4 = [...o4 ? i13.map((e13) => ({ name: e13, value: "", options: o4 })) : [], ...i13.map((e13) => ({ name: e13, value: "", options: a5 }))];
              await n12(l4, {});
            } } };
            let l3 = n12, c3 = false;
            return { getAll: r12, setAll: n12 = async (e13, t13) => {
              let r13 = !c3 && Object.keys(t13).length > 0;
              await l3(e13, r13 ? t13 : {}), r13 && (c3 = true);
            }, setItems: a4, removedItems: o3, storage: { isServer: true, getItem: async (e13) => {
              if ("string" == typeof a4[e13]) return a4[e13];
              if (o3[e13]) return null;
              let t13 = await r12([e13]), n13 = await aP(e13, async (e14) => {
                let r13 = t13?.find(({ name: t14 }) => t14 === e14) || null;
                return r13 ? r13.value : null;
              });
              return n13 ? "string" != typeof n13 ? n13 : aj(n13) : null;
            }, setItem: async (t13, s13) => {
              t13.endsWith("-code-verifier") && await a$({ getAll: r12, setAll: n12, setItems: { [t13]: s13 }, removedItems: {} }, { cookieOptions: e12?.cookieOptions ?? null, cookieEncoding: i12 }), a4[t13] = s13, delete o3[t13];
            }, removeItem: async (t13) => {
              (aN.test(t13) || t13.endsWith("-flows-code-verifier")) && await a$({ getAll: r12, setAll: n12, setItems: {}, removedItems: { [t13]: true } }, { cookieOptions: e12?.cookieOptions ?? null, cookieEncoding: i12 }), delete a4[t13], o3[t13] = true;
            } } };
          })({ ...r11, cookieEncoding: r11?.cookieEncoding ?? "base64url" }, true), c2 = new a_(e11, t11, { ...r11, global: { ...r11?.global, headers: { ...r11?.global?.headers, "X-Client-Info": "supabase-ssr/0.12.7 createServerClient" } }, auth: { ...r11?.cookieOptions?.name ? { storageKey: r11.cookieOptions.name } : null, ...r11?.auth, flowType: "pkce", autoRefreshToken: false, detectSessionInUrl: false, persistSession: true, skipAutoInitialize: true, storage: s11, ...r11?.cookies && "encode" in r11.cookies && "tokens-only" === r11.cookies.encode ? { userStorage: r11?.auth?.userStorage ?? /* @__PURE__ */ (function(e12 = {}) {
            return { getItem: (t12) => e12[t12] || null, setItem: (t12, r12) => {
              e12[t12] = r12;
            }, removeItem: (t12) => {
              delete e12[t12];
            } };
          })() } : null } });
          return c2.auth.onAuthStateChange(async (e12) => {
            (Object.keys(o2).length > 0 || Object.keys(l2).length > 0) && ("SIGNED_IN" === e12 || "TOKEN_REFRESHED" === e12 || "USER_UPDATED" === e12 || "PASSWORD_RECOVERY" === e12 || "SIGNED_OUT" === e12 || "MFA_CHALLENGE_VERIFIED" === e12) && await a$({ getAll: i11, setAll: a3, setItems: o2, removedItems: l2 }, { cookieOptions: r11?.cookieOptions ?? null, cookieEncoding: r11?.cookieEncoding ?? "base64url" });
          }), c2;
        })("https://ejvxfbafumebcerokqxm.supabase.co", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVqdnhmYmFmdW1lYmNlcm9rcXhtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ2MDQ0NjAsImV4cCI6MjExMDE4MDQ2MH0.0FGXrxsG4MuajY8PAEazvQkTinXBvVlfy3X93GJ7N2U", { cookies: { getAll: () => e10.cookies.getAll(), setAll(t11) {
          t11.forEach(({ name: t12, value: r11 }) => e10.cookies.set(t12, r11)), n10 = aM.NextResponse.next({ request: e10 }), t11.forEach(({ name: e11, value: t12, options: r11 }) => n10.cookies.set(e11, t12, r11));
        } } }), { data: { user: i10 } } = await s10.auth.getUser(), a2 = (e11) => (n10.cookies.getAll().forEach((t11) => e11.cookies.set(t11)), e11);
        return r10 ? i10 && aB.includes(t10) ? a2(aM.NextResponse.redirect(new URL("/today", e10.url))) : n10 : i10 ? n10 : a2(aM.NextResponse.redirect(new URL("/auth/sign-in", e10.url)));
      }
      e.s(["config", 0, { matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|manifest.webmanifest|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)"] }, "proxy", 0, aH], 22685);
      let aG = { ...e.i(22685) }, aW = "/proxy", aV = aG.proxy || aG.default;
      if ("function" != typeof aV) throw new class extends Error {
        constructor(e10) {
          super(e10), this.stack = "";
        }
      }(`The Proxy file "${aW}" must export a function named \`proxy\` or a default function.`);
      let az = async (t10) => {
        var r10, n10;
        let s10, i10;
        {
          i10 = performance.timeOrigin + performance.now();
          let { join: a2, relative: o2 } = e.r(50227), { ensureInstrumentationRegisteredWithDeferredSpans: l2 } = e.r(94533), c2 = a2(process.cwd(), (null == (r10 = t10.request.requestMeta) ? void 0 : r10.relativeProjectDir) || ""), u2 = null == (n10 = t10.request.requestMeta) ? void 0 : n10.distDir, h2 = u2 ? o2(c2, u2) : ".next";
          s10 = await l2(c2, h2);
        }
        try {
          return await t7({ ...t10, IncrementalCache: rH, incrementalCacheHandler: null, page: aW, handler: async (...e10) => {
            try {
              return await aV(...e10);
            } catch (s11) {
              let t11 = e10[0], r11 = new URL(t11.url), n11 = r11.pathname + r11.search;
              throw await c(s11, { path: n11, method: t11.method, headers: Object.fromEntries(t11.headers.entries()) }, { routerKind: "Pages Router", routePath: "/proxy", routeType: "proxy", revalidateReason: void 0 }), s11;
            }
          }, emitInstrumentationSpans: s10, requestStartTime: i10 });
        } catch (e10) {
          try {
            null == s10 || s10();
          } catch {
          }
          throw e10;
        }
      };
      async function aK(e10, t10) {
        let r10 = await az({ request: { url: e10.url, method: e10.method, headers: R(e10.headers), nextConfig: { basePath: "", i18n: "", trailingSlash: false, experimental: { cacheLife: { default: { stale: 300, revalidate: 900, expire: 4294967294 }, seconds: { stale: 30, revalidate: 1, expire: 60 }, minutes: { stale: 300, revalidate: 60, expire: 3600 }, hours: { stale: 300, revalidate: 3600, expire: 86400 }, days: { stale: 300, revalidate: 86400, expire: 604800 }, weeks: { stale: 300, revalidate: 604800, expire: 2592e3 }, max: { stale: 300, revalidate: 2592e3, expire: 31536e3 } }, authInterrupts: false, clientParamParsingOrigins: [] } }, page: { name: aW }, body: "GET" !== e10.method && "HEAD" !== e10.method ? e10.body ?? void 0 : void 0, waitUntil: t10.waitUntil, requestMeta: t10.requestMeta, signal: t10.signal || new AbortController().signal } });
        return null == t10.waitUntil || t10.waitUntil.call(t10, r10.waitUntil), r10.response;
      }
      e.s(["default", 0, az, "handler", 0, aK], 89997);
    }, 35367, (e, t, r) => {
      t.exports = e.r(14747);
    }, 22947, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true });
      var n = { getTestReqInfo: function() {
        return l;
      }, withRequest: function() {
        return o;
      } };
      for (var s in n) Object.defineProperty(r, s, { enumerable: true, get: n[s] });
      let i = new (e.r(78500)).AsyncLocalStorage();
      function a(e2, t2) {
        let r2 = t2.header(e2, "next-test-proxy-port");
        if (!r2) return;
        let n2 = t2.url(e2);
        return { url: n2, proxyPort: Number(r2), testData: t2.header(e2, "next-test-data") || "" };
      }
      function o(e2, t2, r2) {
        let n2 = a(e2, t2);
        return n2 ? i.run(n2, r2) : r2();
      }
      function l(e2, t2) {
        let r2 = i.getStore();
        return r2 || (e2 && t2 ? a(e2, t2) : void 0);
      }
    }, 49883, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true });
      var n = { handleFetch: function() {
        return c;
      }, interceptFetch: function() {
        return u;
      }, reader: function() {
        return a;
      } };
      for (var s in n) Object.defineProperty(r, s, { enumerable: true, get: n[s] });
      let i = e.r(22947), a = { url: (e2) => e2.url, header: (e2, t2) => e2.headers.get(t2) };
      async function o(e2, t2) {
        let { url: r2, method: n2, headers: s2, body: i2, cache: a2, credentials: o2, integrity: l2, mode: c2, redirect: u2, referrer: h, referrerPolicy: d } = t2;
        return { testData: e2, api: "fetch", request: { url: r2, method: n2, headers: [...Array.from(s2), ["next-test-stack", (function() {
          let e3 = (Error().stack ?? "").split("\n");
          for (let t3 = 1; t3 < e3.length; t3++) if (e3[t3].length > 0) {
            e3 = e3.slice(t3);
            break;
          }
          return (e3 = (e3 = (e3 = e3.filter((e4) => !e4.includes("/next/dist/"))).slice(0, 5)).map((e4) => e4.replace("webpack-internal:///(rsc)/", "").trim())).join("    ");
        })()]], body: i2 ? Buffer.from(await t2.arrayBuffer()).toString("base64") : null, cache: a2, credentials: o2, integrity: l2, mode: c2, redirect: u2, referrer: h, referrerPolicy: d } };
      }
      function l(e2, t2) {
        return t2.headers.set("next-test-internal", "1"), e2(t2);
      }
      async function c(e2, t2) {
        let r2 = (0, i.getTestReqInfo)(t2, a);
        if (!r2) return l(e2, t2);
        let { testData: n2, proxyPort: s2 } = r2, c2 = await o(n2, t2), u2 = await e2(`http://localhost:${s2}`, { method: "POST", body: JSON.stringify(c2), headers: { "next-test-internal": "1" }, next: { internal: true } });
        if (!u2.ok) throw Error(`Proxy request failed: ${u2.status}`);
        let h = await u2.json(), { api: d } = h;
        switch (d) {
          case "continue":
            return l(e2, t2);
          case "abort":
          case "unhandled":
            throw Error(`Proxy request aborted [${t2.method} ${t2.url}]`);
          case "fetch":
            return (function(e3) {
              let { status: t3, headers: r3, body: n3 } = e3.response;
              return new Response(n3 ? Buffer.from(n3, "base64") : null, { status: t3, headers: new Headers(r3) });
            })(h);
          default:
            return d;
        }
      }
      function u(t2) {
        return e.g.fetch = function(e2, r2) {
          var n2;
          return (null == r2 || null == (n2 = r2.next) ? void 0 : n2.internal) ? t2(e2, r2) : c(t2, new Request(e2, r2));
        }, () => {
          e.g.fetch = t2;
        };
      }
    }, 76532, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true });
      var n = { interceptTestApis: function() {
        return o;
      }, wrapRequestHandler: function() {
        return l;
      } };
      for (var s in n) Object.defineProperty(r, s, { enumerable: true, get: n[s] });
      let i = e.r(22947), a = e.r(49883);
      function o() {
        return (0, a.interceptFetch)(e.g.fetch);
      }
      function l(e2) {
        return (t2, r2) => (0, i.withRequest)(t2, a.reader, () => e2(t2, r2));
      }
    }, 30009, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true });
      var n = { ACTION_SUFFIX: function() {
        return m;
      }, APP_DIR_ALIAS: function() {
        return B;
      }, CACHE_ONE_YEAR_SECONDS: function() {
        return C;
      }, DOT_NEXT_ALIAS: function() {
        return M;
      }, ESLINT_DEFAULT_DIRS: function() {
        return eo;
      }, GSP_NO_RETURNED_VALUE: function() {
        return et;
      }, GSSP_COMPONENT_MEMBER_ERROR: function() {
        return es;
      }, GSSP_NO_RETURNED_VALUE: function() {
        return er;
      }, HTML_CONTENT_TYPE_HEADER: function() {
        return a;
      }, INFINITE_CACHE: function() {
        return I;
      }, INSTRUMENTATION_HOOK_FILENAME: function() {
        return D;
      }, JSON_CONTENT_TYPE_HEADER: function() {
        return o;
      }, MATCHED_PATH_HEADER: function() {
        return u;
      }, MIDDLEWARE_FILENAME: function() {
        return N;
      }, MIDDLEWARE_LOCATION_REGEXP: function() {
        return j;
      }, NEXT_BODY_SUFFIX: function() {
        return v;
      }, NEXT_CACHE_IMPLICIT_TAG_ID: function() {
        return A;
      }, NEXT_CACHE_REVALIDATED_TAGS_HEADER: function() {
        return S;
      }, NEXT_CACHE_REVALIDATE_TAG_TOKEN_HEADER: function() {
        return E;
      }, NEXT_CACHE_ROOT_PARAM_TAG_ID: function() {
        return O;
      }, NEXT_CACHE_SOFT_TAG_MAX_LENGTH: function() {
        return x;
      }, NEXT_CACHE_TAGS_HEADER: function() {
        return _;
      }, NEXT_CACHE_TAG_MAX_ITEMS: function() {
        return R;
      }, NEXT_CACHE_TAG_MAX_LENGTH: function() {
        return P;
      }, NEXT_DATA_SUFFIX: function() {
        return y;
      }, NEXT_INTERCEPTION_MARKER_PREFIX: function() {
        return c;
      }, NEXT_META_SUFFIX: function() {
        return b;
      }, NEXT_NAV_DEPLOYMENT_ID_HEADER: function() {
        return w;
      }, NEXT_QUERY_PARAM_PREFIX: function() {
        return l;
      }, NEXT_RESUME_HEADER: function() {
        return k;
      }, NEXT_RESUME_STATE_LENGTH_HEADER: function() {
        return T;
      }, NON_STANDARD_NODE_ENV: function() {
        return ei;
      }, PAGES_DIR_ALIAS: function() {
        return U;
      }, PRERENDER_REVALIDATE_HEADER: function() {
        return h;
      }, PRERENDER_REVALIDATE_ONLY_GENERATED_HEADER: function() {
        return d;
      }, PROXY_FILENAME: function() {
        return $;
      }, PROXY_LOCATION_REGEXP: function() {
        return L;
      }, PUBLIC_DIR_MIDDLEWARE_CONFLICT: function() {
        return J;
      }, ROOT_DIR_ALIAS: function() {
        return q;
      }, RSC_ACTION_CLIENT_WRAPPER_ALIAS: function() {
        return K;
      }, RSC_ACTION_ENCRYPTION_ALIAS: function() {
        return z;
      }, RSC_ACTION_PROXY_ALIAS: function() {
        return G;
      }, RSC_ACTION_VALIDATE_ALIAS: function() {
        return H;
      }, RSC_CACHE_WRAPPER_ALIAS: function() {
        return W;
      }, RSC_DYNAMIC_IMPORT_WRAPPER_ALIAS: function() {
        return V;
      }, RSC_MOD_REF_PROXY_ALIAS: function() {
        return F;
      }, RSC_SEGMENTS_DIR_SUFFIX: function() {
        return p;
      }, RSC_SEGMENT_SUFFIX: function() {
        return f;
      }, RSC_SUFFIX: function() {
        return g;
      }, SERVER_PROPS_EXPORT_ERROR: function() {
        return ee;
      }, SERVER_PROPS_GET_INIT_PROPS_CONFLICT: function() {
        return Y;
      }, SERVER_PROPS_SSG_CONFLICT: function() {
        return Q;
      }, SERVER_RUNTIME: function() {
        return el;
      }, SSG_FALLBACK_EXPORT_ERROR: function() {
        return ea;
      }, SSG_GET_INITIAL_PROPS_CONFLICT: function() {
        return X;
      }, STATIC_STATUS_PAGE_GET_INITIAL_PROPS_ERROR: function() {
        return Z;
      }, TEXT_PLAIN_CONTENT_TYPE_HEADER: function() {
        return i;
      }, UNSTABLE_REVALIDATE_RENAME_ERROR: function() {
        return en;
      }, WEBPACK_LAYERS: function() {
        return eh;
      }, WEBPACK_RESOURCE_QUERIES: function() {
        return ed;
      }, WEB_SOCKET_MAX_RECONNECTIONS: function() {
        return ec;
      } };
      for (var s in n) Object.defineProperty(r, s, { enumerable: true, get: n[s] });
      let i = "text/plain", a = "text/html; charset=utf-8", o = "application/json; charset=utf-8", l = "nxtP", c = "nxtI", u = "x-matched-path", h = "x-prerender-revalidate", d = "x-prerender-revalidate-if-generated", p = ".segments", f = ".segment.rsc", g = ".rsc", m = ".action", y = ".json", b = ".meta", v = ".body", w = "x-nextjs-deployment-id", _ = "x-next-cache-tags", S = "x-next-revalidated-tags", E = "x-next-revalidate-tag-token", k = "next-resume", T = "x-next-resume-state-length", R = 128, P = 256, x = 1024, A = "_N_T_", O = "_N_RP_", C = 31536e3, I = 4294967294, N = "middleware", j = `(?:src/)?${N}`, $ = "proxy", L = `(?:src/)?${$}`, D = "instrumentation", U = "private-next-pages", M = "private-dot-next", q = "private-next-root-dir", B = "private-next-app-dir", F = "private-next-rsc-mod-ref-proxy", H = "private-next-rsc-action-validate", G = "private-next-rsc-server-reference", W = "private-next-rsc-cache-wrapper", V = "private-next-rsc-track-dynamic-import", z = "private-next-rsc-action-encryption", K = "private-next-rsc-action-client-wrapper", J = "You can not have a '_next' folder inside of your public folder. This conflicts with the internal '/_next' route. https://nextjs.org/docs/messages/public-next-folder-conflict", X = "You can not use getInitialProps with getStaticProps. To use SSG, please remove your getInitialProps", Y = "You can not use getInitialProps with getServerSideProps. Please remove getInitialProps.", Q = "You can not use getStaticProps or getStaticPaths with getServerSideProps. To use SSG, please remove getServerSideProps", Z = "can not have getInitialProps/getServerSideProps, https://nextjs.org/docs/messages/404-get-initial-props", ee = "pages with `getServerSideProps` can not be exported. See more info here: https://nextjs.org/docs/messages/gssp-export", et = "Your `getStaticProps` function did not return an object. Did you forget to add a `return`?", er = "Your `getServerSideProps` function did not return an object. Did you forget to add a `return`?", en = "The `unstable_revalidate` property is available for general use.\nPlease use `revalidate` instead.", es = "can not be attached to a page's component and must be exported from the page. See more info here: https://nextjs.org/docs/messages/gssp-component-member", ei = 'You are using a non-standard "NODE_ENV" value in your environment. This creates inconsistencies in the project and is strongly advised against. Read more: https://nextjs.org/docs/messages/non-standard-node-env', ea = "Pages with `fallback` enabled in `getStaticPaths` can not be exported. See more info here: https://nextjs.org/docs/messages/ssg-fallback-true-export", eo = ["app", "pages", "components", "lib", "src"], el = { edge: "edge", experimentalEdge: "experimental-edge", nodejs: "nodejs" }, ec = 12, eu = { shared: "shared", reactServerComponents: "rsc", serverSideRendering: "ssr", actionBrowser: "action-browser", apiNode: "api-node", apiEdge: "api-edge", middleware: "middleware", instrument: "instrument", edgeAsset: "edge-asset", appPagesBrowser: "app-pages-browser", pagesDirBrowser: "pages-dir-browser", pagesDirEdge: "pages-dir-edge", pagesDirNode: "pages-dir-node" }, eh = { ...eu, GROUP: { builtinReact: [eu.reactServerComponents, eu.actionBrowser], serverOnly: [eu.reactServerComponents, eu.actionBrowser, eu.instrument, eu.middleware], neutralTarget: [eu.apiNode, eu.apiEdge], clientOnly: [eu.serverSideRendering, eu.appPagesBrowser], bundled: [eu.reactServerComponents, eu.actionBrowser, eu.serverSideRendering, eu.appPagesBrowser, eu.shared, eu.instrument, eu.middleware], appPages: [eu.reactServerComponents, eu.serverSideRendering, eu.appPagesBrowser, eu.actionBrowser] } }, ed = { edgeSSREntry: "__next_edge_ssr_entry__", metadata: "__next_metadata__", metadataRoute: "__next_metadata_route__", metadataImageMeta: "__next_metadata_image_meta__" };
    }, 18697, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true });
      var n = { atLeastOneTask: function() {
        return o;
      }, scheduleImmediate: function() {
        return a;
      }, scheduleOnNextTick: function() {
        return i;
      }, waitAtLeastOneReactRenderTask: function() {
        return l;
      } };
      for (var s in n) Object.defineProperty(r, s, { enumerable: true, get: n[s] });
      let i = (e2) => {
        Promise.resolve().then(() => {
          process.nextTick(e2);
        });
      }, a = (e2) => {
        setImmediate(e2);
      };
      function o() {
        return new Promise((e2) => a(e2));
      }
      function l() {
        return new Promise((e2) => setImmediate(e2));
      }
    }, 66229, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true }), Object.defineProperty(r, "after", { enumerable: true, get: function() {
        return i;
      } });
      let n = e.r(56704), s = e.r(32319);
      function i(e2) {
        let t2 = n.workAsyncStorage.getStore(), r2 = s.workUnitAsyncStorage.getStore();
        if (!t2 || !r2) throw Error("`after` was called outside a request scope. Read more: https://nextjs.org/docs/messages/next-dynamic-api-wrong-context");
        let { afterContext: i2 } = t2;
        return i2.after(e2, r2);
      }
    }, 3368, (e, t, r) => {
      "use strict";
      var n, s;
      Object.defineProperty(r, "__esModule", { value: true }), n = e.r(66229), s = r, Object.keys(n).forEach(function(e2) {
        "default" === e2 || Object.prototype.hasOwnProperty.call(s, e2) || Object.defineProperty(s, e2, { enumerable: true, get: function() {
          return n[e2];
        } });
      });
    }, 21401, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true });
      var n = { abortAndThrowOnSynchronousRequestDataAccess: function() {
        return y;
      }, abortOnSynchronousPlatformIOAccess: function() {
        return m;
      }, accessedDynamicData: function() {
        return _;
      }, annotateDynamicAccess: function() {
        return R;
      }, consumeDynamicAccess: function() {
        return S;
      }, createDynamicTrackingState: function() {
        return c;
      }, createHangingInputAbortSignal: function() {
        return k;
      }, formatDynamicAPIAccesses: function() {
        return E;
      }, getFirstDynamicReason: function() {
        return u;
      }, isPrerenderInterruptedError: function() {
        return w;
      }, markCurrentScopeAsDynamic: function() {
        return h;
      }, throwToInterruptStaticGeneration: function() {
        return d;
      }, trackDynamicDataInDynamicRender: function() {
        return p;
      } };
      for (var s in n) Object.defineProperty(r, s, { enumerable: true, get: n[s] });
      let i = e.r(77753), a = e.r(80773), o = e.r(32319), l = e.r(18697);
      function c(e2) {
        return { isDebugDynamicAccesses: e2, dynamicAccesses: [], syncDynamicErrorWithStack: null, syncDynamicErrorWithStackPostMicrotask: false };
      }
      function u(e2) {
        var t2;
        return null == (t2 = e2.dynamicAccesses[0]) ? void 0 : t2.expression;
      }
      function h(e2, t2, r2) {
        if (t2) switch (t2.type) {
          case "cache":
          case "unstable-cache":
          case "private-cache":
            return;
        }
        if (!e2.forceDynamic && !e2.forceStatic) {
          if (e2.dynamicShouldError) throw new a.StaticGenBailoutError(`Route ${e2.route} with \`dynamic = "error"\` couldn't be rendered statically because it used \`${r2}\`. See more info here: https://nextjs.org/docs/app/building-your-application/rendering/static-and-dynamic#dynamic-rendering`);
          if (t2) switch (t2.type) {
            case "prerender-legacy":
              t2.revalidate = 0;
              let n2 = new i.DynamicServerError(`Route ${e2.route} couldn't be rendered statically because it used ${r2}. See more info here: https://nextjs.org/docs/messages/dynamic-server-error`);
              throw e2.dynamicUsageDescription = r2, e2.dynamicUsageStack = n2.stack, n2;
            case "request":
              f(t2);
          }
        }
      }
      function d(e2, t2, r2) {
        let n2 = new i.DynamicServerError(`Route ${t2.route} couldn't be rendered statically because it used \`${e2}\`. See more info here: https://nextjs.org/docs/messages/dynamic-server-error`);
        throw r2.revalidate = 0, t2.dynamicUsageDescription = e2, t2.dynamicUsageStack = n2.stack, n2;
      }
      function p(e2) {
        switch (e2.type) {
          case "cache":
          case "unstable-cache":
          case "private-cache":
            return;
          case "prerender":
          case "prerender-runtime":
          case "prerender-legacy":
          case "prerender-client":
          case "validation-client":
          case "build-time-generator":
            break;
          case "request":
            f(e2);
        }
      }
      function f(e2) {
      }
      function g(e2, t2, r2) {
        let n2 = v(`Route ${e2} needs to bail out of prerendering at this point because it used ${t2}.`);
        r2.controller.abort(n2);
        let s2 = r2.dynamicTracking;
        s2 && s2.dynamicAccesses.push({ stack: s2.isDebugDynamicAccesses ? Error().stack : void 0, expression: t2 });
      }
      function m(e2, t2, r2, n2) {
        let s2 = n2.dynamicTracking;
        s2 && null === s2.syncDynamicErrorWithStack && (s2.syncDynamicErrorWithStack = r2, queueMicrotask(() => {
          s2.syncDynamicErrorWithStackPostMicrotask = true;
        })), g(e2, t2, n2);
      }
      function y(e2, t2, r2, n2) {
        if (false === n2.controller.signal.aborted) {
          g(e2, t2, n2);
          let s2 = n2.dynamicTracking;
          s2 && null === s2.syncDynamicErrorWithStack && (s2.syncDynamicErrorWithStack = r2);
        }
        throw v(`Route ${e2} needs to bail out of prerendering at this point because it used ${t2}.`);
      }
      let b = "NEXT_PRERENDER_INTERRUPTED";
      function v(e2) {
        let t2 = Error(e2);
        return t2.digest = b, t2;
      }
      function w(e2) {
        return "object" == typeof e2 && null !== e2 && e2.digest === b && "name" in e2 && "message" in e2 && e2 instanceof Error;
      }
      function _(e2) {
        return e2.length > 0;
      }
      function S(e2, t2) {
        return e2.dynamicAccesses.push(...t2.dynamicAccesses), e2.dynamicAccesses;
      }
      function E(e2) {
        return e2.filter((e3) => "string" == typeof e3.stack && e3.stack.length > 0).map(({ expression: e3, stack: t2 }) => (t2 = t2.split("\n").slice(4).filter((e4) => !(e4.includes("node_modules/next/") || e4.includes(" (<anonymous>)") || e4.includes(" (node:"))).join("\n"), `Dynamic API Usage Debug - ${e3}:
${t2}`));
      }
      function k(e2) {
        switch (e2.type) {
          case "prerender":
          case "prerender-runtime":
            let t2 = new AbortController();
            if (e2.cacheSignal) e2.cacheSignal.inputReady().then(() => {
              t2.abort();
            });
            else {
              let r2 = (0, o.getStagedRenderingController)(e2);
              r2 && null !== r2.finalStage ? r2.waitForStage(r2.finalStage).then(() => (0, l.scheduleOnNextTick)(() => t2.abort()), T) : (0, l.scheduleOnNextTick)(() => t2.abort());
            }
            return t2.signal;
          case "prerender-client":
          case "validation-client":
          case "prerender-legacy":
          case "request":
          case "cache":
          case "private-cache":
          case "unstable-cache":
          case "build-time-generator":
            return;
        }
      }
      function T() {
      }
      function R(e2, t2) {
        let r2 = t2.dynamicTracking;
        r2 && r2.dynamicAccesses.push({ stack: r2.isDebugDynamicAccesses ? Error().stack : void 0, expression: e2 });
      }
    }, 53652, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true });
      var n, s, i = { EnsureStaticLevel: function() {
        return c;
      }, resolveEnsureStaticConfig: function() {
        return h;
      }, resolveEnsureStaticLevel: function() {
        return u;
      } };
      for (var a in i) Object.defineProperty(r, a, { enumerable: true, get: i[a] });
      let o = e.r(34728), l = e.r(49111);
      var c = ((n = {})[n.None = 0] = "None", n[n.Shell = 1] = "Shell", n[n.Prefetch = 2] = "Prefetch", n[n.Navigation = 3] = "Navigation", n);
      async function u(e2, t2) {
        switch (await h(e2, t2)) {
          case "auto":
          case false:
            return 0;
          case "shell":
            return 1;
          case "prefetch":
            return 2;
          case "navigation":
            return 3;
        }
      }
      async function h(e2, t2) {
        let { config: r2, filePath: n2 } = await d(e2);
        if (!t2) switch (r2) {
          case "auto":
            r2 = "prefetch";
            break;
          case false:
          case "shell": {
            let e3 = r2;
            r2 = "prefetch", console.warn(`${f(e3)} has no effect unless the route is using Partial Prefetching.
  (from: ${n2})`);
          }
        }
        return false === r2 ? "auto" : r2;
      }
      async function d(e2) {
        var t2;
        let { mod: r2, filePath: n2 } = await (0, l.getLayoutOrPageModule)(e2), s2 = { config: ((t2 = r2) ? t2.ensureStatic : void 0) ?? "auto", filePath: n2 ?? null }, i2 = null, a2 = null, { parallelRoutes: c2 } = (0, o.parseLoaderTree)(e2);
        for (let e3 in c2) {
          let t3 = c2[e3], r3 = await d(t3);
          if (i2) switch (y(r3.config, i2.config)) {
            case 2:
              "auto" === i2.config && "auto" !== r3.config && (i2 = r3, a2 = e3);
              break;
            case 4:
            case 1:
            case 3:
              throw Error(`Parallel slots cannot have incompatible \`ensureStatic\`.
  ${p(a2)}: 
    ${f(i2.config)}
    (from: ${i2.filePath})

  ${p(e3)}: 
    ${f(r3.config)}
    (from: ${r3.filePath})

 Possible fixes:
 - Remove one of the \`ensureStatic\` exports
 - Change one of the  \`ensureStatic\` exports to match the other`);
          }
          else i2 = r3, a2 = e3;
        }
        if (!i2) return s2;
        {
          let e3 = y(i2.config, s2.config);
          switch (e3) {
            case 2:
              if ("auto" === s2.config && "auto" !== i2.config) return i2;
              return s2;
            case 3:
              return i2;
            case 1:
            case 4:
              throw Error((1 === e3 ? "A child segment cannot override a parent segment with a less-constrained `ensureStatic`." : "A child segment cannot override a parent segment with an incompatible `ensureStatic`.") + `
  Parent has: 
    ${f(s2.config)}
    (from: ${s2.filePath})
  Child has: 
    ${f(i2.config)}
    (from: ${i2.filePath})

 Possible fixes:
 - Remove one of the \`ensureStatic\` exports
 - Change one of the  \`ensureStatic\` exports to match the other`);
          }
        }
      }
      function p(e2) {
        return "children" === e2 ? e2 : `@${e2}`;
      }
      function f(e2) {
        return `export const ensureStatic = ${JSON.stringify(e2)}`;
      }
      var g = ((s = g || {})[s.LessConstrained = 1] = "LessConstrained", s[s.Compatible = 2] = "Compatible", s[s.MoreConstrained = 3] = "MoreConstrained", s[s.Incompatible = 4] = "Incompatible", s);
      let m = ["shell", "prefetch", "navigation"];
      function y(e2, t2) {
        if ("auto" === e2 || "auto" === t2 || false === e2 && false === t2) return 2;
        if (false === e2 || false === t2) return 4;
        let r2 = m.indexOf(e2), n2 = m.indexOf(t2);
        return r2 < n2 ? 1 : r2 === n2 ? 2 : 3;
      }
    }, 98771, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true });
      var n, s, i = { RENDER_STAGE_ADVANCE_ORDER: function() {
        return u;
      }, RenderStage: function() {
        return c;
      }, StagedRenderingController: function() {
        return f;
      }, SyncIOMode: function() {
        return p;
      }, getNextStage: function() {
        return h;
      }, isAdvanceableRenderStage: function() {
        return d;
      } };
      for (var a in i) Object.defineProperty(r, a, { enumerable: true, get: i[a] });
      let o = e.r(35121), l = e.r(45470);
      var c = ((n = {})[n.Before = 1] = "Before", n[n.ShellStatic = 10] = "ShellStatic", n[n.PrefetchStatic_prefetchApi = 11] = "PrefetchStatic_prefetchApi", n[n.PrefetchStatic = 12] = "PrefetchStatic", n[n.NavigationStatic = 13] = "NavigationStatic", n[n.Static = 14] = "Static", n[n.ShellRuntime = 20] = "ShellRuntime", n[n.PrefetchRuntime_prefetchApi = 21] = "PrefetchRuntime_prefetchApi", n[n.PrefetchRuntime = 22] = "PrefetchRuntime", n[n.NavigationRuntime = 23] = "NavigationRuntime", n[n.Dynamic = 30] = "Dynamic", n[n.Abandoned = 40] = "Abandoned", n);
      let u = [10, 11, 12, 13, 14, 20, 21, 22, 23, 30];
      function h(e2) {
        return u[u.indexOf(e2) + 1];
      }
      function d(e2) {
        return 1 < e2 && e2 <= 30;
      }
      var p = ((s = {})[s.Untracked = 1] = "Untracked", s[s.AllowedInRuntimeOrDynamic = 2] = "AllowedInRuntimeOrDynamic", s[s.AllowedInDynamic = 3] = "AllowedInDynamic", s);
      class f {
        constructor({ abortSignal: e2, abandonController: t2, syncIO: r2, finalStage: n2 }) {
          this.currentStage = 1, this.syncInterruptReason = null, this.triggers = (function() {
            let e3 = {};
            for (let t3 of u) e3[t3] = (function() {
              let { promise: e4, resolve: t4, reject: r3 } = (0, l.createPromiseWithResolvers)();
              return { state: "pending", triggeredAt: null, promise: e4, _listeners: [], _resolvePromise: t4, _rejectPromise: r3 };
            })();
            return e3;
          })(), this.abortSignal = e2, this.abandonController = t2, this.syncIOMode = r2, this.finalStage = n2, e2 && e2.addEventListener("abort", () => {
            let { reason: t3 } = e2;
            for (let e3 of Object.values(this.triggers)) {
              var r3, n3;
              r3 = e3, n3 = t3, "pending" === r3.state && (r3.state = "cancelled", r3._listeners.length = 0, r3.promise.catch(g), r3._rejectPromise(n3));
            }
          }, { once: true }), t2 && t2.signal.addEventListener("abort", () => {
            this.abandonRender();
          }, { once: true });
        }
        onStage(e2, t2) {
          var r2, n2;
          r2 = this.triggers[e2], n2 = t2, "pending" === r2.state ? r2._listeners.push(n2) : n2();
        }
        shouldTrackSyncInterrupt() {
          let { syncIOMode: e2, currentStage: t2 } = this;
          switch (e2) {
            case 1:
              return false;
            case 2:
              return t2 > 1 && t2 <= 14;
            case 3:
              return t2 > 1 && t2 < 30;
          }
        }
        syncInterruptCurrentStageWithReason(e2) {
          let { currentStage: t2 } = this;
          if (1 !== t2 && 30 !== t2 && 40 !== t2) {
            if (this.abandonController) return void this.abandonController.abort();
            if (this.abortSignal) {
              this.syncInterruptReason = e2, this.currentStage = 40;
              return;
            }
            this.syncInterruptReason = e2, this.advanceStage(30);
          }
        }
        getSyncInterruptReason() {
          return this.syncInterruptReason;
        }
        getStageEndTime(e2) {
          return this.triggers[h(e2)].triggeredAt ?? 1 / 0;
        }
        abandonRender() {
          let { currentStage: e2 } = this;
          if (1 === e2) throw new o.InvariantError("A render that hasn't started yet cannot be abandoned");
          if (30 === e2 || 40 === e2) return;
          let t2 = u.indexOf(e2) + 1, r2 = u.indexOf(30);
          for (let e3 = t2; e3 < r2; e3++) this.resolveStage(u[e3]);
          this.currentStage = 40;
        }
        advanceStage(e2) {
          if (null !== this.finalStage && e2 > this.finalStage) throw new o.InvariantError(`Attempted to advance to stage ${c[e2]} but the render is limited to ${c[this.finalStage]}`);
          let { currentStage: t2 } = this;
          if (30 === t2 || 40 === t2 || e2 <= t2) return;
          this.currentStage = e2;
          let r2 = 1 === t2 ? 0 : u.indexOf(t2) + 1, n2 = u.indexOf(e2);
          for (let e3 = r2; e3 <= n2; e3++) this.resolveStage(u[e3]);
        }
        resolveStage(e2) {
          var t2 = this.triggers[e2];
          if ("pending" === t2.state) {
            t2.state = "triggered", t2.triggeredAt = performance.now() + performance.timeOrigin;
            try {
              let { _listeners: e3 } = t2;
              for (let t3 = 0; t3 < e3.length; t3++) e3[t3]();
              e3.length = 0;
            } finally {
              t2._resolvePromise();
            }
          }
        }
        getStagePromise(e2) {
          return this.triggers[e2].promise;
        }
        waitForStage(e2) {
          return this.getStagePromise(e2);
        }
        delayUntilStage(e2, t2, r2) {
          let n2 = this.getStagePromise(e2).then(() => r2);
          return this.abortSignal && n2.catch(g), n2;
        }
      }
      function g() {
      }
    }, 37138, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true });
      var n = { ClientHookDynamicError: function() {
        return f;
      }, RENDER_STAGES_BY_DATA_KIND: function() {
        return B;
      }, applyOwnerStack: function() {
        return F;
      }, createPrerenderDataTracking: function() {
        return k;
      }, finishPrerenderDataTracking: function() {
        return T;
      }, isClientHookDynamicError: function() {
        return g;
      }, isHangingPromiseRejectionError: function() {
        return u;
      }, makeClientHookHangingPromise: function() {
        return j;
      }, makeDevtoolsIOAwarePromise: function() {
        return U;
      }, makeDynamicHangingPromise: function() {
        return y;
      }, makeFallbackParamsHangingPromise: function() {
        return E;
      }, makePrefetchHangingPromise: function() {
        return S;
      }, makePromiseFromTrigger: function() {
        return D;
      }, makeSessionDataHangingPromise: function() {
        return v;
      }, makeURLDataHangingPromise: function() {
        return w;
      }, makeUnknownRuntimeDataHangingPromise: function() {
        return _;
      }, makeUntrackedHangingPromise: function() {
        return b;
      }, trackFallbackParamsAccessed: function() {
        return x;
      }, trackIncompatibleShellContent: function() {
        return N;
      }, trackPromiseUsed: function() {
        return M;
      }, trackURLDataAccessed: function() {
        return P;
      } };
      for (var s in n) Object.defineProperty(r, s, { enumerable: true, get: n[s] });
      let i = e.r(35121), a = e.r(45470), o = e.r(53652), l = e.r(98771), c = e.r(56704);
      function u(e2) {
        return "object" == typeof e2 && null !== e2 && "digest" in e2 && e2.digest === h;
      }
      e.r(32319), e.r(59043);
      let h = "HANGING_PROMISE_REJECTION";
      class d extends Error {
        constructor(e2, t2) {
          super(`During prerendering, ${t2} rejects when the prerender is complete. Typically these errors are handled by React but if you move ${t2} to a different context by using \`setTimeout\`, \`after\`, or similar functions you may observe this error and you should handle it in that context. This occurred at route "${e2}".`), this.route = e2, this.expression = t2, this.digest = h;
        }
      }
      let p = "CLIENT_HOOK_DYNAMIC";
      class f extends Error {
        constructor(e2, t2) {
          super(`Route "${e2}": Next.js encountered URL data \`${t2}\` in a Client Component outside of \`<Suspense>\`.

This blocks prerendering because the value is only available at runtime.

Ways to fix this:
  - [stream] Wrap the component in \`<Suspense fallback={...}>\` so the hook value streams in after prerendering
  - [block] Set \`export const instant = false\` to allow a blocking route

Learn more: https://nextjs.org/docs/messages/blocking-prerender-client-hook`), this.digest = p;
        }
      }
      function g(e2) {
        return "object" == typeof e2 && null !== e2 && "digest" in e2 && e2.digest === p;
      }
      let m = /* @__PURE__ */ new WeakMap();
      function y(e2, t2, r2) {
        return $(e2, new d(t2, r2));
      }
      function b(e2, t2, r2) {
        return $(e2, new d(t2, r2));
      }
      function v(e2, t2, r2, n2) {
        return M($(e2, new d(t2, r2)), R.bind(null, n2, r2));
      }
      function w(e2, t2, r2, n2) {
        let s2 = $(e2, new d(t2, r2));
        return null === n2 ? s2 : M(s2, P.bind(null, n2, r2));
      }
      function _(e2, t2, r2, n2) {
        return v(e2, t2, r2, n2);
      }
      function S(e2, t2, r2) {
        return b(e2, t2, r2);
      }
      function E(e2, t2, r2, n2) {
        let s2 = $(e2, new d(t2, r2));
        return null === n2 ? s2 : M(s2, x.bind(null, n2, r2));
      }
      function k() {
        return { runtimeDataAccessed: (0, a.createPromiseWithResolvers)(), shouldAttemptStaticShell: true, shouldAttemptStaticPrefetch: true };
      }
      function T(e2) {
        e2.runtimeDataAccessed.resolve(false);
      }
      function R(e2, t2) {
        A(e2, 1, t2);
      }
      function P(e2, t2) {
        A(e2, 2, t2);
      }
      function x(e2, t2) {
        A(e2, 3, t2);
      }
      function A(e2, t2, r2) {
        if ("prerender" === e2.type) {
          let { prerenderDataTracking: n2, stagedRendering: s2 } = e2;
          if (!n2 || !s2) return;
          let { currentStage: a2 } = s2;
          if (a2 === l.RenderStage.Before) return void console.error(new i.InvariantError("Unexpected trackRuntimeDataAccessed in the Before stage."));
          if (a2 >= l.RenderStage.NavigationStatic) return;
          let c2 = e2.ensureStaticLevel ?? o.EnsureStaticLevel.None;
          switch (t2) {
            case 1: {
              let e3 = null;
              a2 <= l.RenderStage.ShellStatic && c2 < o.EnsureStaticLevel.Shell && (n2.shouldAttemptStaticShell = false, e3 ??= l.RenderStage.ShellStatic, null == C || C(r2, "shell")), a2 <= l.RenderStage.PrefetchStatic && c2 < o.EnsureStaticLevel.Prefetch && (n2.shouldAttemptStaticPrefetch = false, e3 ??= l.RenderStage.PrefetchStatic, null == C || C(r2, "prefetch")), null !== e3 && O(n2, s2, e3);
              break;
            }
            case 3:
              if (e2.isFallbackUpgradeable) {
                c2 < o.EnsureStaticLevel.Prefetch && (O(n2, s2, l.RenderStage.PrefetchStatic), null == I || I());
                break;
              }
            case 2:
              a2 <= l.RenderStage.PrefetchStatic && c2 < o.EnsureStaticLevel.Prefetch && (n2.shouldAttemptStaticPrefetch = false, null == C || C(r2, "prefetch"), O(n2, s2, l.RenderStage.PrefetchStatic));
          }
        }
      }
      function O(e2, t2, r2) {
        let { runtimeDataAccessed: n2 } = e2;
        t2.currentStage >= r2 ? n2.resolve(true) : t2.onStage(r2, n2.resolve.bind(null, true));
      }
      let C = process.env.NEXT_PRIVATE_DEBUG_RUNTIME_DATA ? (e2, t2) => {
        let { route: r2 } = c.workAsyncStorage.getStore();
        console.log(`Route '${r2}': deopting to a runtime ${t2} because it used ${e2}`);
      } : void 0, I = process.env.NEXT_PRIVATE_DEBUG_RUNTIME_DATA ? () => {
        let { route: e2 } = c.workAsyncStorage.getStore();
        console.log(`Route '${e2}': marking upgradeable fallback as runtime prefetchable`);
      } : void 0;
      function N(e2, t2) {
        let { stagedRendering: r2 } = e2;
        if (!r2) return;
        let { currentStage: n2 } = r2;
        if (n2 !== l.RenderStage.Dynamic && n2 !== l.RenderStage.Abandoned) {
          if (process.env.NEXT_PRIVATE_DEBUG_VALIDATION) {
            let e3 = c.workAsyncStorage.getStore();
            console.log(`Route ${e3.route}: Incompatible shell content: ${t2}`);
          }
          e2.hasIncompatibleShellContent = true;
        }
      }
      function j(e2, t2) {
        return $(e2, t2);
      }
      function $(e2, t2) {
        if (e2.aborted) return Promise.reject(t2);
        {
          let r2 = new Promise((r3, n2) => {
            let s2 = n2.bind(null, t2), i2 = m.get(e2);
            if (i2) i2.push(s2);
            else {
              let t3 = [s2];
              m.set(e2, t3), e2.addEventListener("abort", () => {
                for (let e3 = 0; e3 < t3.length; e3++) t3[e3]();
              }, { once: true });
            }
          });
          return r2.catch(L), r2;
        }
      }
      function L() {
      }
      function D(e2, t2) {
        let r2 = e2.then(() => t2);
        return r2.catch(L), r2;
      }
      function U(e2, t2, r2) {
        return t2.stagedRendering ? t2.stagedRendering.delayUntilStage(r2, void 0, e2) : new Promise((t3) => {
          setTimeout(() => {
            t3(e2);
          }, 0);
        });
      }
      function M(e2, t2) {
        return q.from(e2, t2);
      }
      class q extends Promise {
        #r;
        static get [Symbol.species]() {
          return Promise;
        }
        static from(e2, t2) {
          let r2 = new q(e2.then.bind(e2));
          return r2.#r = t2, Promise.prototype.then.call(r2, void 0, L), r2;
        }
        then(e2, t2) {
          let r2 = this.#r;
          if (r2) try {
            r2();
          } catch (e3) {
            console.error(e3);
          }
          return Promise.prototype.then.call(this, e2, t2);
        }
        constructor(...e2) {
          super(...e2), this.#r = null;
        }
      }
      let B = { sessionData: l.RenderStage.ShellRuntime, staticUrlData: { prefetchApi: { static: l.RenderStage.PrefetchStatic_prefetchApi, runtime: l.RenderStage.PrefetchRuntime_prefetchApi }, static: l.RenderStage.PrefetchStatic, runtime: l.RenderStage.PrefetchRuntime }, runtimeUrlData: l.RenderStage.PrefetchRuntime };
      function F(e2) {
        return e2;
      }
    }, 49111, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true });
      var n = { getComponentTypeModule: function() {
        return o;
      }, getLayoutOrPageModule: function() {
        return a;
      } };
      for (var s in n) Object.defineProperty(r, s, { enumerable: true, get: n[s] });
      let i = e.r(27898);
      async function a(e2) {
        let t2, r2, n2, { layout: s2, page: a2, defaultPage: o2 } = e2[2], l = void 0 !== s2, c = void 0 !== a2, u = void 0 !== o2 && e2[0] === i.DEFAULT_SEGMENT_KEY;
        return l ? (t2 = await s2[0](), r2 = "layout", n2 = s2[1]) : c ? (t2 = await a2[0](), r2 = "page", n2 = a2[1]) : u && (t2 = await o2[0](), r2 = "page", n2 = o2[1]), { mod: t2, modType: r2, filePath: n2 };
      }
      async function o(e2, t2) {
        let { [t2]: r2 } = e2[2];
        if (void 0 !== r2) return await r2[0]();
      }
    }, 44822, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true }), Object.defineProperty(r, "connection", { enumerable: true, get: function() {
        return h;
      } });
      let n = e.r(56704), s = e.r(32319), i = e.r(21401), a = e.r(80773), o = e.r(37138), l = e.r(19048);
      e.r(98771);
      let c = e.r(35121), u = e.r(66208);
      function h() {
        let e2 = n.workAsyncStorage.getStore(), t2 = s.workUnitAsyncStorage.getStore();
        if (e2) {
          if (t2 && !(0, l.isRequestApiAllowedInCurrentPhase)(t2)) throw Error(`Route ${e2.route} used \`connection()\` inside \`after()\` while rendering. The \`connection()\` function is used to indicate the subsequent code must only run when there is an actual Request, but \`after()\` executes after the request, so this function is not allowed in this scope. See more info here: https://nextjs.org/docs/app/api-reference/functions/after`);
          if (e2.forceStatic) return Promise.resolve(void 0);
          if (e2.dynamicShouldError) throw new a.StaticGenBailoutError(`Route ${e2.route} with \`dynamic = "error"\` couldn't be rendered statically because it used \`connection()\`. See more info here: https://nextjs.org/docs/app/building-your-application/rendering/static-and-dynamic#dynamic-rendering`);
          if (t2) switch (t2.type) {
            case "cache": {
              let t3 = (0, u.createConnectionInPublicUseCacheError)(e2.route);
              throw Error.captureStackTrace(t3, h), (0, o.applyOwnerStack)(t3), e2.invalidDynamicUsageError ??= t3, t3;
            }
            case "private-cache": {
              let t3 = (0, u.createConnectionInPrivateUseCacheError)(e2.route);
              throw Error.captureStackTrace(t3, h), (0, o.applyOwnerStack)(t3), e2.invalidDynamicUsageError ??= t3, t3;
            }
            case "unstable-cache":
              throw (0, u.createConnectionInUnstableCacheError)(e2.route);
            case "build-time-generator":
              throw Error(`Route ${e2.route} used \`connection()\` inside \`${t2.functionName}\`. This is not supported because \`${t2.functionName}\` runs at build time without an HTTP request. Read more: https://nextjs.org/docs/messages/next-dynamic-api-wrong-context`);
            case "prerender":
            case "prerender-client":
            case "prerender-runtime":
              return (0, o.makeDynamicHangingPromise)(t2.renderSignal, e2.route, "`connection()`");
            case "validation-client": {
              let e3 = "`connection`";
              throw new c.InvariantError(`${e3} must not be used within a Client Component. Next.js should be preventing ${e3} from being included in Client Components statically, but did not in this case.`);
            }
            case "prerender-legacy":
              return (0, i.throwToInterruptStaticGeneration)("connection", e2, t2);
            case "request":
              if ((0, i.trackDynamicDataInDynamicRender)(t2), t2.asyncApiPromises) return t2.asyncApiPromises.connection;
              return Promise.resolve(void 0);
          }
        }
        (0, s.throwForMissingRequestStore)("connection");
      }
    }, 19048, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true });
      var n = { isRequestApiAllowedInCurrentPhase: function() {
        return h;
      }, throwForSearchParamsAccessInUseCache: function() {
        return u;
      }, throwWithStaticGenerationBailoutErrorWithDynamicError: function() {
        return c;
      } };
      for (var s in n) Object.defineProperty(r, s, { enumerable: true, get: n[s] });
      let i = e.r(80773), a = e.r(20635), o = e.r(24725), l = e.r(66208);
      function c(e2, t2) {
        throw new i.StaticGenBailoutError(`Route ${e2} with \`dynamic = "error"\` couldn't be rendered statically because it used ${t2}. See more info here: https://nextjs.org/docs/app/building-your-application/rendering/static-and-dynamic#dynamic-rendering`);
      }
      function u(e2, t2) {
        let r2 = (0, l.createSearchParamsInUseCacheError)(e2.route);
        throw Error.captureStackTrace(r2, t2), e2.invalidDynamicUsageError ??= r2, r2;
      }
      function h(e2) {
        switch (e2.phase) {
          case "action":
          case "render":
            return true;
          case "after": {
            let e3 = a.actionAsyncStorage.getStore();
            if (e3 && (e3.isAppRoute || e3.isAction)) return true;
            let t2 = o.afterTaskAsyncStorage.getStore();
            if (t2) return "action" === t2.rootTaskSpawnPhase;
            return false;
          }
        }
      }
    }, 66208, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true });
      var n = { createCacheLifeOutsideUseCacheError: function() {
        return P;
      }, createCacheTagOutsideUseCacheError: function() {
        return R;
      }, createConnectionInPrivateUseCacheError: function() {
        return m;
      }, createConnectionInPublicUseCacheError: function() {
        return g;
      }, createConnectionInUnstableCacheError: function() {
        return y;
      }, createCookiesInUnstableCacheError: function() {
        return h;
      }, createCookiesInUseCacheError: function() {
        return u;
      }, createDraftModeMutationInUnstableCacheError: function() {
        return _;
      }, createDraftModeMutationInUseCacheError: function() {
        return w;
      }, createHeadersInUnstableCacheError: function() {
        return p;
      }, createHeadersInUseCacheError: function() {
        return d;
      }, createNestedCacheShortExpireError: function() {
        return A;
      }, createNestedCacheZeroRevalidateError: function() {
        return x;
      }, createRevalidateDuringRenderError: function() {
        return S;
      }, createRevalidateInBuildTimeGeneratorError: function() {
        return k;
      }, createRevalidateInCachedFunctionError: function() {
        return E;
      }, createRouteHandlerRequestInUnstableCacheError: function() {
        return v;
      }, createRouteHandlerRequestInUseCacheError: function() {
        return b;
      }, createSearchParamsInUseCacheError: function() {
        return f;
      }, createUseCachePrivateInsidePublicUseCacheError: function() {
        return O;
      }, createUseCachePrivateInsideUnstableCacheError: function() {
        return C;
      }, createUseCachePrivateOutsideRequestContextError: function() {
        return I;
      } };
      for (var s in n) Object.defineProperty(r, s, { enumerable: true, get: n[s] });
      let i = "https://nextjs.org/docs/messages/next-request-in-use-cache", a = "https://nextjs.org/docs/app/api-reference/functions/unstable_cache", o = "https://nextjs.org/docs/messages/use-cache-private-composition", l = "https://nextjs.org/docs/messages/revalidate-in-use-cache", c = "https://nextjs.org/docs/messages/nested-use-cache-no-explicit-cachelife";
      function u(e2) {
        return Error(`Route "${e2}": \`cookies()\` can't be read inside \`"use cache"\`. Read it outside the cached function and pass what you need as an argument.
Learn more: ${i}`);
      }
      function h(e2) {
        return Error(`Route "${e2}": \`cookies()\` can't be read inside \`unstable_cache()\`. Read it outside the cached function and pass what you need as an argument.
Learn more: ${a}`);
      }
      function d(e2) {
        return Error(`Route "${e2}": \`headers()\` can't be read inside \`"use cache"\`. Read it outside the cached function and pass what you need as an argument.
Learn more: ${i}`);
      }
      function p(e2) {
        return Error(`Route "${e2}": \`headers()\` can't be read inside \`unstable_cache()\`. Read it outside the cached function and pass what you need as an argument.
Learn more: ${a}`);
      }
      function f(e2) {
        return Error(`Route "${e2}": \`searchParams\` can't be read inside \`"use cache"\`. Await it outside the cached function and pass what you need as an argument.
Learn more: ${i}`);
      }
      function g(e2) {
        return Error(`Route "${e2}": \`connection()\` can't be called inside \`"use cache"\` because cached functions may run during prerendering, without an incoming request. Call it outside the cached function.
Learn more: ${i}`);
      }
      function m(e2) {
        return Error(`Route "${e2}": \`connection()\` can't be called inside \`"use cache: private"\` because private cached functions may run during prefetching, without a navigation request. Call it outside the cached function.
Learn more: https://nextjs.org/docs/app/api-reference/directives/use-cache-private`);
      }
      function y(e2) {
        return Error(`Route "${e2}": \`connection()\` can't be called inside \`unstable_cache()\` because cached functions may run during prerendering, without an incoming request. Call it outside the cached function.
Learn more: ${a}`);
      }
      function b(e2, t2) {
        return Error(`Route "${e2}": \`${t2}\` can't be read inside \`"use cache"\`. Read it outside the cached function and pass what you need as an argument.
Learn more: ${i}`);
      }
      function v(e2, t2) {
        return Error(`Route "${e2}": \`${t2}\` can't be read inside \`unstable_cache()\`. Read it outside the cached function and pass what you need as an argument.
Learn more: ${a}`);
      }
      function w(e2, t2) {
        return Error(`Route "${e2}": \`${t2}\` can't be called inside \`"use cache"\`. Draft mode can be read inside a cached function, but enabling or disabling it must happen outside.
Learn more: ${i}`);
      }
      function _(e2, t2) {
        return Error(`Route "${e2}": \`${t2}\` can't be called inside \`unstable_cache()\`. Draft mode can be read inside a cached function, but enabling or disabling it must happen outside.
Learn more: ${a}`);
      }
      function S(e2, t2) {
        return Error(`Route "${e2}": \`${t2}\` can't be called during render. Call it from a Server Action or Route Handler instead.
Learn more: ${l}`);
      }
      function E(e2, t2) {
        return Error(`Route "${e2}": \`${t2}\` can't be called inside a cached function. Call it from a Server Action or Route Handler instead.
Learn more: ${l}`);
      }
      function k(e2, t2, r2) {
        return Error(`Route "${e2}": \`${t2}\` can't be called inside \`${r2}\`. Call it from a Server Action or Route Handler instead.
Learn more: ${l}`);
      }
      function T(e2) {
        return void 0 === e2 ? "" : `Route "${e2}": `;
      }
      function R(e2) {
        return Error(`${T(e2)}\`cacheTag()\` can only be called inside a \`"use cache"\` or \`"use cache: private"\` function.
Learn more: https://nextjs.org/docs/messages/cache-tag-outside-use-cache`);
      }
      function P(e2) {
        return Error(`${T(e2)}\`cacheLife()\` can only be called inside a \`"use cache"\` or \`"use cache: private"\` function.
Learn more: https://nextjs.org/docs/messages/cache-life-outside-use-cache`);
      }
      function x(e2, t2) {
        return Error(`Route "${e2}": A nested \`"use cache"\` with \`revalidate: 0\` is inside an outer \`"use cache"\` that has no \`cacheLife()\`. Add \`cacheLife()\` to the outer one to choose whether to prerender it with a non-zero \`revalidate\` or keep it dynamic with \`revalidate: 0\`.
Learn more: ${c}`, { cause: t2 });
      }
      function A(e2, t2) {
        return Error(`Route "${e2}": A nested \`"use cache"\` with a short \`expire\` (under 5 minutes) is inside an outer \`"use cache"\` that has no \`cacheLife()\`. Add \`cacheLife()\` to the outer one to choose whether to prerender it with a longer \`expire\` or keep it dynamic with a short \`expire\`.
Learn more: ${c}`, { cause: t2 });
      }
      function O(e2) {
        return Error(`Route "${e2}": \`"use cache: private"\` can't be nested inside \`"use cache"\` because a shared cached function can't depend on private request data. Nest it only inside another \`"use cache: private"\`.
Learn more: ${o}`);
      }
      function C(e2) {
        return Error(`Route "${e2}": \`"use cache: private"\` can't be used inside \`unstable_cache()\` because \`unstable_cache()\` uses a shared cache that can't contain private request data. Call the private cached function outside \`unstable_cache()\`.
Learn more: ${o}`);
      }
      function I(e2, t2) {
        return Error(`Route "${e2}": \`"use cache: private"\` needs an active request, so it can't be used during \`${t2}\` or other build-time contexts. Move it to a request-time component or function.
Learn more: ${o}`);
      }
    }, 43241, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true });
      var n = { PageSignatureError: function() {
        return i;
      }, RemovedPageError: function() {
        return a;
      }, RemovedUAError: function() {
        return o;
      } };
      for (var s in n) Object.defineProperty(r, s, { enumerable: true, get: n[s] });
      class i extends Error {
        constructor({ page: e2 }) {
          super(`The middleware "${e2}" accepts an async API directly with the form:
  
  export function middleware(request, event) {
    return NextResponse.redirect('/new-location')
  }
  
  Read more: https://nextjs.org/docs/messages/middleware-new-signature
  `);
        }
      }
      class a extends Error {
        constructor() {
          super("The request.page has been deprecated in favour of `URLPattern`.\n  Read more: https://nextjs.org/docs/messages/middleware-request-page\n  ");
        }
      }
      class o extends Error {
        constructor() {
          super("The request.ua has been removed in favour of `userAgent` function.\n  Read more: https://nextjs.org/docs/messages/middleware-parse-user-agent\n  ");
        }
      }
    }, 61400, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true }), Object.defineProperty(r, "NextURL", { enumerable: true, get: function() {
        return u;
      } });
      let n = e.r(12953), s = e.r(16107), i = e.r(26729), a = e.r(7657), o = /^(?:127(?:\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)){3}|\[::1\]|localhost)$/;
      function l(e2, t2) {
        let r2 = new URL(String(e2), t2 && String(t2));
        return o.test(r2.hostname) && (r2.hostname = "localhost"), r2;
      }
      let c = /* @__PURE__ */ Symbol("NextURLInternal");
      class u {
        constructor(e2, t2, r2) {
          let n2, s2;
          "object" == typeof t2 && "pathname" in t2 || "string" == typeof t2 ? (n2 = t2, s2 = r2 || {}) : s2 = r2 || t2 || {}, this[c] = { url: l(e2, n2 ?? s2.base), options: s2, basePath: "" }, this.analyze();
        }
        analyze() {
          var e2, t2, r2, s2, o2;
          let l2 = (0, a.getNextPathnameInfo)(this[c].url.pathname, { nextConfig: this[c].options.nextConfig, parseData: true, i18nProvider: this[c].options.i18nProvider }), u2 = (0, i.getHostname)(this[c].url, this[c].options.headers);
          this[c].domainLocale = this[c].options.i18nProvider ? this[c].options.i18nProvider.detectDomainLocale(u2) : (0, n.detectDomainLocale)(null == (t2 = this[c].options.nextConfig) || null == (e2 = t2.i18n) ? void 0 : e2.domains, u2);
          let h = (null == (r2 = this[c].domainLocale) ? void 0 : r2.defaultLocale) || (null == (o2 = this[c].options.nextConfig) || null == (s2 = o2.i18n) ? void 0 : s2.defaultLocale);
          this[c].url.pathname = l2.pathname, this[c].defaultLocale = h, this[c].basePath = l2.basePath ?? "", this[c].buildId = l2.buildId, this[c].locale = l2.locale ?? h, this[c].trailingSlash = l2.trailingSlash;
        }
        formatPathname() {
          return (0, s.formatNextPathnameInfo)({ basePath: this[c].basePath, buildId: this[c].buildId, defaultLocale: this[c].options.forceLocale ? void 0 : this[c].defaultLocale, locale: this[c].locale, pathname: this[c].url.pathname, trailingSlash: this[c].trailingSlash });
        }
        formatSearch() {
          return this[c].url.search;
        }
        get buildId() {
          return this[c].buildId;
        }
        set buildId(e2) {
          this[c].buildId = e2;
        }
        get locale() {
          return this[c].locale ?? "";
        }
        set locale(e2) {
          var t2, r2;
          if (!this[c].locale || !(null == (r2 = this[c].options.nextConfig) || null == (t2 = r2.i18n) ? void 0 : t2.locales.includes(e2))) throw TypeError(`The NextURL configuration includes no locale "${e2}"`);
          this[c].locale = e2;
        }
        get defaultLocale() {
          return this[c].defaultLocale;
        }
        get domainLocale() {
          return this[c].domainLocale;
        }
        get searchParams() {
          return this[c].url.searchParams;
        }
        get host() {
          return this[c].url.host;
        }
        set host(e2) {
          this[c].url.host = e2;
        }
        get hostname() {
          return this[c].url.hostname;
        }
        set hostname(e2) {
          this[c].url.hostname = e2;
        }
        get port() {
          return this[c].url.port;
        }
        set port(e2) {
          this[c].url.port = e2;
        }
        get protocol() {
          return this[c].url.protocol;
        }
        set protocol(e2) {
          this[c].url.protocol = e2;
        }
        get href() {
          let e2 = this.formatPathname(), t2 = this.formatSearch();
          return `${this.protocol}//${this.host}${e2}${t2}${this.hash}`;
        }
        set href(e2) {
          this[c].url = l(e2), this.analyze();
        }
        get origin() {
          return this[c].url.origin;
        }
        get pathname() {
          return this[c].url.pathname;
        }
        set pathname(e2) {
          this[c].url.pathname = e2;
        }
        get hash() {
          return this[c].url.hash;
        }
        set hash(e2) {
          this[c].url.hash = e2;
        }
        get search() {
          return this[c].url.search;
        }
        set search(e2) {
          this[c].url.search = e2;
        }
        get password() {
          return this[c].url.password;
        }
        set password(e2) {
          this[c].url.password = e2;
        }
        get username() {
          return this[c].url.username;
        }
        set username(e2) {
          this[c].url.username = e2;
        }
        get basePath() {
          return this[c].basePath;
        }
        set basePath(e2) {
          this[c].basePath = e2.startsWith("/") ? e2 : `/${e2}`;
        }
        toString() {
          return this.href;
        }
        toJSON() {
          return this.href;
        }
        [/* @__PURE__ */ Symbol.for("edge-runtime.inspect.custom")]() {
          return { href: this.href, origin: this.origin, protocol: this.protocol, username: this.username, password: this.password, host: this.host, hostname: this.hostname, port: this.port, pathname: this.pathname, search: this.search, searchParams: this.searchParams, hash: this.hash };
        }
        clone() {
          return new u(String(this), this[c].options);
        }
      }
    }, 8126, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true }), Object.defineProperty(r, "ReflectAdapter", { enumerable: true, get: function() {
        return n;
      } });
      class n {
        static get(e2, t2, r2) {
          let n2 = Reflect.get(e2, t2, r2);
          return "function" == typeof n2 ? n2.bind(e2) : n2;
        }
        static set(e2, t2, r2, n2) {
          return Reflect.set(e2, t2, r2, n2);
        }
        static has(e2, t2) {
          return Reflect.has(e2, t2);
        }
        static deleteProperty(e2, t2) {
          return Reflect.deleteProperty(e2, t2);
        }
      }
    }, 77312, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true });
      var n = { RequestCookies: function() {
        return i.RequestCookies;
      }, ResponseCookies: function() {
        return i.ResponseCookies;
      }, stringifyCookie: function() {
        return i.stringifyCookie;
      } };
      for (var s in n) Object.defineProperty(r, s, { enumerable: true, get: n[s] });
      let i = e.r(9254);
    }, 2075, (e, t, r) => {
      "use strict";
      function n() {
        throw Error('ImageResponse moved from "next/server" to "next/og" since Next.js 14, please import from "next/og" instead');
      }
      Object.defineProperty(r, "__esModule", { value: true }), Object.defineProperty(r, "ImageResponse", { enumerable: true, get: function() {
        return n;
      } });
    }, 75447, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true });
      var n = { INTERNALS: function() {
        return c;
      }, NextRequest: function() {
        return u;
      } };
      for (var s in n) Object.defineProperty(r, s, { enumerable: true, get: n[s] });
      let i = e.r(61400), a = e.r(41296), o = e.r(43241), l = e.r(77312), c = /* @__PURE__ */ Symbol("internal request");
      class u extends Request {
        constructor(e2, t2 = {}) {
          let r2 = "string" != typeof e2 && "url" in e2 ? e2.url : String(e2);
          (0, a.validateURL)(r2), t2.body && "half" !== t2.duplex && (t2.duplex = "half"), e2 instanceof Request ? super(e2, t2) : super(r2, t2);
          let n2 = new i.NextURL(r2, { headers: (0, a.toNodeOutgoingHttpHeaders)(this.headers), nextConfig: t2.nextConfig });
          this[c] = { cookies: new l.RequestCookies(this.headers), nextUrl: n2, url: n2.toString() };
        }
        [/* @__PURE__ */ Symbol.for("edge-runtime.inspect.custom")]() {
          return { cookies: this.cookies, nextUrl: this.nextUrl, url: this.url, bodyUsed: this.bodyUsed, cache: this.cache, credentials: this.credentials, destination: this.destination, headers: Object.fromEntries(this.headers), integrity: this.integrity, keepalive: this.keepalive, method: this.method, mode: this.mode, redirect: this.redirect, referrer: this.referrer, referrerPolicy: this.referrerPolicy, signal: this.signal };
        }
        get cookies() {
          return this[c].cookies;
        }
        get nextUrl() {
          return this[c].nextUrl;
        }
        get page() {
          throw new o.RemovedPageError();
        }
        get ua() {
          throw new o.RemovedUAError();
        }
        get url() {
          return this[c].url;
        }
      }
    }, 9052, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true }), Object.defineProperty(r, "NextResponse", { enumerable: true, get: function() {
        return h;
      } });
      let n = e.r(77312), s = e.r(61400), i = e.r(41296), a = e.r(8126), o = e.r(77312), l = /* @__PURE__ */ Symbol("internal response"), c = /* @__PURE__ */ new Set([301, 302, 303, 307, 308]);
      function u(e2, t2) {
        var r2;
        if (null == e2 || null == (r2 = e2.request) ? void 0 : r2.headers) {
          if (!(e2.request.headers instanceof Headers)) throw Error("request.headers must be an instance of Headers");
          let r3 = [];
          for (let [n2, s2] of e2.request.headers) t2.set("x-middleware-request-" + n2, s2), r3.push(n2);
          t2.set("x-middleware-override-headers", r3.join(","));
        }
      }
      class h extends Response {
        constructor(e2, t2 = {}) {
          super(e2, t2);
          let r2 = this.headers, c2 = new Proxy(new o.ResponseCookies(r2), { get(e3, s2, i2) {
            switch (s2) {
              case "delete":
              case "set":
                return (...i3) => {
                  let a2 = Reflect.apply(e3[s2], e3, i3), l2 = new Headers(r2);
                  return a2 instanceof o.ResponseCookies && r2.set("x-middleware-set-cookie", a2.getAll().map((e4) => (0, n.stringifyCookie)(e4)).join(",")), u(t2, l2), a2;
                };
              default:
                return a.ReflectAdapter.get(e3, s2, i2);
            }
          } });
          this[l] = { cookies: c2, url: t2.url ? new s.NextURL(t2.url, { headers: (0, i.toNodeOutgoingHttpHeaders)(r2), nextConfig: t2.nextConfig }) : void 0 };
        }
        [/* @__PURE__ */ Symbol.for("edge-runtime.inspect.custom")]() {
          return { cookies: this.cookies, url: this.url, body: this.body, bodyUsed: this.bodyUsed, headers: Object.fromEntries(this.headers), ok: this.ok, redirected: this.redirected, status: this.status, statusText: this.statusText, type: this.type };
        }
        get cookies() {
          return this[l].cookies;
        }
        static json(e2, t2) {
          let r2 = Response.json(e2, t2);
          return new h(r2.body, r2);
        }
        static redirect(e2, t2) {
          let r2 = "number" == typeof t2 ? t2 : (null == t2 ? void 0 : t2.status) ?? 307;
          if (!c.has(r2)) throw RangeError('Failed to execute "redirect" on "response": Invalid status code');
          let n2 = "object" == typeof t2 ? t2 : {}, s2 = new Headers(null == n2 ? void 0 : n2.headers);
          return s2.set("Location", (0, i.validateURL)(e2)), new h(null, { ...n2, headers: s2, status: r2 });
        }
        static rewrite(e2, t2) {
          let r2 = new Headers(null == t2 ? void 0 : t2.headers);
          return r2.set("x-middleware-rewrite", (0, i.validateURL)(e2)), u(t2, r2), new h(null, { ...t2, headers: r2 });
        }
        static next(e2) {
          let t2 = new Headers(null == e2 ? void 0 : e2.headers);
          return t2.set("x-middleware-next", "1"), u(e2, t2), new h(null, { ...e2, headers: t2 });
        }
      }
    }, 98214, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true }), Object.defineProperty(r, "URLPattern", { enumerable: true, get: function() {
        return n;
      } });
      let n = "u" < typeof URLPattern ? void 0 : URLPattern;
    }, 60567, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true });
      var n, s = { isBot: function() {
        return o;
      }, userAgent: function() {
        return c;
      }, userAgentFromString: function() {
        return l;
      } };
      for (var i in s) Object.defineProperty(r, i, { enumerable: true, get: s[i] });
      let a = (n = e.r(6992)) && n.__esModule ? n : { default: n };
      function o(e2) {
        return /Googlebot|Mediapartners-Google|AdsBot-Google|googleweblight|Storebot-Google|Google-PageRenderer|Google-InspectionTool|Bingbot|BingPreview|Slurp|DuckDuckBot|baiduspider|yandex|sogou|LinkedInBot|bitlybot|tumblr|vkShare|quora link preview|facebookexternalhit|facebookcatalog|Twitterbot|applebot|redditbot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|ia_archiver|GPTBot/i.test(e2);
      }
      function l(e2) {
        return { ...(0, a.default)(e2), isBot: void 0 !== e2 && o(e2) };
      }
      function c({ headers: e2 }) {
        return l(e2.get("user-agent") || void 0);
      }
    }, 41296, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true });
      var n = { fromNodeOutgoingHttpHeaders: function() {
        return a;
      }, normalizeNextQueryParam: function() {
        return u;
      }, splitCookiesString: function() {
        return o;
      }, toNodeOutgoingHttpHeaders: function() {
        return l;
      }, validateURL: function() {
        return c;
      } };
      for (var s in n) Object.defineProperty(r, s, { enumerable: true, get: n[s] });
      let i = e.r(30009);
      function a(e2) {
        let t2 = new Headers();
        for (let [r2, n2] of Object.entries(e2)) for (let e3 of Array.isArray(n2) ? n2 : [n2]) void 0 !== e3 && ("number" == typeof e3 && (e3 = e3.toString()), t2.append(r2, e3));
        return t2;
      }
      function o(e2) {
        var t2, r2, n2, s2, i2, a2 = [], o2 = 0;
        function l2() {
          for (; o2 < e2.length && /\s/.test(e2.charAt(o2)); ) o2 += 1;
          return o2 < e2.length;
        }
        for (; o2 < e2.length; ) {
          for (t2 = o2, i2 = false; l2(); ) if ("," === (r2 = e2.charAt(o2))) {
            for (n2 = o2, o2 += 1, l2(), s2 = o2; o2 < e2.length && "=" !== (r2 = e2.charAt(o2)) && ";" !== r2 && "," !== r2; ) o2 += 1;
            o2 < e2.length && "=" === e2.charAt(o2) ? (i2 = true, o2 = s2, a2.push(e2.substring(t2, n2)), t2 = o2) : o2 = n2 + 1;
          } else o2 += 1;
          (!i2 || o2 >= e2.length) && a2.push(e2.substring(t2, e2.length));
        }
        return a2;
      }
      function l(e2) {
        let t2 = {}, r2 = [];
        if (e2) for (let [n2, s2] of e2.entries()) "set-cookie" === n2.toLowerCase() ? (r2.push(...o(s2)), t2[n2] = 1 === r2.length ? r2[0] : r2) : t2[n2] = s2;
        return t2;
      }
      function c(e2) {
        try {
          return String(new URL(String(e2)));
        } catch (t2) {
          throw Error(`URL is malformed "${String(e2)}". Please use only absolute URLs - https://nextjs.org/docs/messages/middleware-relative-urls`, { cause: t2 });
        }
      }
      function u(e2) {
        for (let t2 of [i.NEXT_QUERY_PARAM_PREFIX, i.NEXT_INTERCEPTION_MARKER_PREFIX]) if (e2 !== t2 && e2.startsWith(t2)) return e2.substring(t2.length);
        return null;
      }
    }, 26729, (e, t, r) => {
      "use strict";
      function n(e2, t2) {
        let r2;
        if (t2?.host && !Array.isArray(t2.host)) r2 = t2.host.toString().split(":", 1)[0];
        else {
          if (!e2.hostname) return;
          r2 = e2.hostname;
        }
        return r2.toLowerCase();
      }
      Object.defineProperty(r, "__esModule", { value: true }), Object.defineProperty(r, "getHostname", { enumerable: true, get: function() {
        return n;
      } });
    }, 12953, (e, t, r) => {
      "use strict";
      function n(e2, t2, r2) {
        if (e2) {
          for (let n2 of (r2 && (r2 = r2.toLowerCase()), e2)) if (t2 === n2.domain?.split(":", 1)[0].toLowerCase() || r2 === n2.defaultLocale.toLowerCase() || n2.locales?.some((e3) => e3.toLowerCase() === r2)) return n2;
        }
      }
      Object.defineProperty(r, "__esModule", { value: true }), Object.defineProperty(r, "detectDomainLocale", { enumerable: true, get: function() {
        return n;
      } });
    }, 96045, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true }), Object.defineProperty(r, "normalizeLocalePath", { enumerable: true, get: function() {
        return s;
      } });
      let n = /* @__PURE__ */ new WeakMap();
      function s(e2, t2) {
        let r2;
        if (!t2) return { pathname: e2 };
        let s2 = n.get(t2);
        s2 || (s2 = t2.map((e3) => e3.toLowerCase()), n.set(t2, s2));
        let i = e2.split("/", 2);
        if (!i[1]) return { pathname: e2 };
        let a = i[1].toLowerCase(), o = s2.indexOf(a);
        return o < 0 ? { pathname: e2 } : (r2 = t2[o], { pathname: e2 = e2.slice(r2.length + 1) || "/", detectedLocale: r2 });
      }
    }, 35121, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true }), Object.defineProperty(r, "InvariantError", { enumerable: true, get: function() {
        return n;
      } });
      class n extends Error {
        constructor(e2, t2) {
          super(`Invariant: ${e2.endsWith(".") ? e2 : e2 + "."} This is a bug in Next.js.`, t2), this.name = "InvariantError";
        }
      }
    }, 45470, (e, t, r) => {
      "use strict";
      function n() {
        let e2, t2, r2 = new Promise((r3, n2) => {
          e2 = r3, t2 = n2;
        });
        return { resolve: e2, reject: t2, promise: r2 };
      }
      Object.defineProperty(r, "__esModule", { value: true }), Object.defineProperty(r, "createPromiseWithResolvers", { enumerable: true, get: function() {
        return n;
      } });
    }, 99256, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true }), Object.defineProperty(r, "addLocale", { enumerable: true, get: function() {
        return i;
      } });
      let n = e.r(11959), s = e.r(86984);
      function i(e2, t2, r2, i2) {
        if (!t2 || t2 === r2) return e2;
        let a = e2.toLowerCase();
        return !i2 && ((0, s.pathHasPrefix)(a, "/api") || (0, s.pathHasPrefix)(a, `/${t2.toLowerCase()}`)) ? e2 : (0, n.addPathPrefix)(e2, `/${t2}`);
      }
    }, 11959, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true }), Object.defineProperty(r, "addPathPrefix", { enumerable: true, get: function() {
        return s;
      } });
      let n = e.r(52799);
      function s(e2, t2) {
        if (!e2.startsWith("/") || !t2) return e2;
        let { pathname: r2, query: s2, hash: i } = (0, n.parsePath)(e2);
        return `${t2}${r2}${s2}${i}`;
      }
    }, 30652, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true }), Object.defineProperty(r, "addPathSuffix", { enumerable: true, get: function() {
        return s;
      } });
      let n = e.r(52799);
      function s(e2, t2) {
        if (!e2.startsWith("/") || !t2) return e2;
        let { pathname: r2, query: s2, hash: i } = (0, n.parsePath)(e2);
        return `${r2}${t2}${s2}${i}`;
      }
    }, 16107, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true }), Object.defineProperty(r, "formatNextPathnameInfo", { enumerable: true, get: function() {
        return o;
      } });
      let n = e.r(57520), s = e.r(11959), i = e.r(30652), a = e.r(99256);
      function o(e2) {
        let t2 = (0, a.addLocale)(e2.pathname, e2.locale, e2.buildId ? void 0 : e2.defaultLocale, e2.ignorePrefix);
        return (e2.buildId || !e2.trailingSlash) && (t2 = (0, n.removeTrailingSlash)(t2)), e2.buildId && (t2 = (0, i.addPathSuffix)((0, s.addPathPrefix)(t2, `/_next/data/${e2.buildId}`), "/" === e2.pathname ? "index.json" : ".json")), t2 = (0, s.addPathPrefix)(t2, e2.basePath), !e2.buildId && e2.trailingSlash ? t2.endsWith("/") ? t2 : (0, i.addPathSuffix)(t2, "/") : (0, n.removeTrailingSlash)(t2);
      }
    }, 7657, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true }), Object.defineProperty(r, "getNextPathnameInfo", { enumerable: true, get: function() {
        return a;
      } });
      let n = e.r(96045), s = e.r(92624), i = e.r(86984);
      function a(e2, t2) {
        let { basePath: r2, i18n: a2, trailingSlash: o } = t2.nextConfig ?? {}, l = { pathname: e2, trailingSlash: "/" !== e2 ? e2.endsWith("/") : o };
        r2 && (0, i.pathHasPrefix)(l.pathname, r2) && (l.pathname = (0, s.removePathPrefix)(l.pathname, r2), l.basePath = r2);
        let c = l.pathname;
        if (l.pathname.startsWith("/_next/data/") && l.pathname.endsWith(".json")) {
          let e3 = l.pathname.replace(/^\/_next\/data\//, "").replace(/\.json$/, "").split("/");
          l.buildId = e3[0], c = "index" !== e3[1] ? `/${e3.slice(1).join("/")}` : "/", true === t2.parseData && (l.pathname = c);
        }
        if (a2) {
          let e3 = t2.i18nProvider ? t2.i18nProvider.analyze(l.pathname) : (0, n.normalizeLocalePath)(l.pathname, a2.locales);
          l.locale = e3.detectedLocale, l.pathname = e3.pathname ?? l.pathname, !e3.detectedLocale && l.buildId && (e3 = t2.i18nProvider ? t2.i18nProvider.analyze(c) : (0, n.normalizeLocalePath)(c, a2.locales)).detectedLocale && (l.locale = e3.detectedLocale);
        }
        return l;
      }
    }, 34728, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true }), Object.defineProperty(r, "parseLoaderTree", { enumerable: true, get: function() {
        return s;
      } });
      let n = e.r(27898);
      function s(e2) {
        let [t2, r2, s2, i] = e2, { layout: a, template: o } = s2, { page: l } = s2;
        l = t2 === n.DEFAULT_SEGMENT_KEY ? s2.defaultPage : l;
        let c = a?.[1] || o?.[1] || l?.[1];
        return { page: l, segment: t2, modules: s2, conventionPath: c, parallelRoutes: r2, staticSiblings: i };
      }
    }, 52799, (e, t, r) => {
      "use strict";
      function n(e2) {
        let t2 = e2.indexOf("#"), r2 = e2.indexOf("?"), n2 = r2 > -1 && (t2 < 0 || r2 < t2);
        return n2 || t2 > -1 ? { pathname: e2.substring(0, n2 ? r2 : t2), query: n2 ? e2.substring(r2, t2 > -1 ? t2 : void 0) : "", hash: t2 > -1 ? e2.slice(t2) : "" } : { pathname: e2, query: "", hash: "" };
      }
      Object.defineProperty(r, "__esModule", { value: true }), Object.defineProperty(r, "parsePath", { enumerable: true, get: function() {
        return n;
      } });
    }, 86984, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true }), Object.defineProperty(r, "pathHasPrefix", { enumerable: true, get: function() {
        return s;
      } });
      let n = e.r(52799);
      function s(e2, t2) {
        if ("string" != typeof e2) return false;
        let { pathname: r2 } = (0, n.parsePath)(e2);
        return r2 === t2 || r2.startsWith(t2 + "/");
      }
    }, 92624, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true }), Object.defineProperty(r, "removePathPrefix", { enumerable: true, get: function() {
        return s;
      } });
      let n = e.r(86984);
      function s(e2, t2) {
        if (!(0, n.pathHasPrefix)(e2, t2)) return e2;
        let r2 = e2.slice(t2.length);
        return r2.startsWith("/") ? r2 : `/${r2}`;
      }
    }, 57520, (e, t, r) => {
      "use strict";
      function n(e2) {
        return 47 === e2.charCodeAt(e2.length - 1) && e2.length > 1 ? e2.slice(0, -1) : e2;
      }
      Object.defineProperty(r, "__esModule", { value: true }), Object.defineProperty(r, "removeTrailingSlash", { enumerable: true, get: function() {
        return n;
      } });
    }, 27898, (e, t, r) => {
      "use strict";
      Object.defineProperty(r, "__esModule", { value: true });
      var n = { DEFAULT_SEGMENT_KEY: function() {
        return u;
      }, NOT_FOUND_SEGMENT_KEY: function() {
        return h;
      }, PAGE_SEGMENT_KEY: function() {
        return c;
      }, computeSelectedLayoutSegment: function() {
        return l;
      }, getSegmentValue: function() {
        return i;
      }, getSelectedLayoutSegmentPath: function() {
        return function e2(t2, r2, n2 = true, s2 = []) {
          let a2;
          if (n2) a2 = t2[1][r2];
          else {
            let e3 = t2[1];
            a2 = e3.children ?? Object.values(e3)[0];
          }
          if (!a2) return s2;
          let o2 = i(a2[0]);
          return o2 && o2 !== c ? (s2.push(o2), e2(a2, r2, false, s2)) : s2;
        };
      }, isGroupSegment: function() {
        return a;
      }, isParallelRouteSegment: function() {
        return o;
      } };
      for (var s in n) Object.defineProperty(r, s, { enumerable: true, get: n[s] });
      function i(e2) {
        return Array.isArray(e2) ? e2[1] : e2;
      }
      function a(e2) {
        return "(" === e2[0] && e2.endsWith(")");
      }
      function o(e2) {
        return e2.startsWith("@") && "@children" !== e2;
      }
      function l(e2, t2) {
        if (!e2 || 0 === e2.length) return null;
        let r2 = "children" === t2 ? e2[0] : e2[e2.length - 1];
        return r2 === u ? null : r2;
      }
      let c = "__PAGE__", u = "__DEFAULT__", h = "/_not-found";
    }, 55207, (e, t, r) => {
      let n = { NextRequest: e.r(75447).NextRequest, NextResponse: e.r(9052).NextResponse, ImageResponse: e.r(2075).ImageResponse, userAgentFromString: e.r(60567).userAgentFromString, userAgent: e.r(60567).userAgent, URLPattern: e.r(98214).URLPattern, after: e.r(3368).after, connection: e.r(44822).connection };
      t.exports = n, r.NextRequest = n.NextRequest, r.NextResponse = n.NextResponse, r.ImageResponse = n.ImageResponse, r.userAgentFromString = n.userAgentFromString, r.userAgent = n.userAgent, r.URLPattern = n.URLPattern, r.after = n.after, r.connection = n.connection;
    }];
  }
});

// node-builtins:node:crypto
import * as mod5 from "node:crypto";
var require_node_crypto = __commonJS({
  "node-builtins:node:crypto"(exports, module) {
    module.exports = mod5.default ?? mod5;
  }
});

// .open-next/middleware/node_modules/next/dist/server/app-render/action-async-storage-instance.js
var require_action_async_storage_instance = __commonJS({
  ".open-next/middleware/node_modules/next/dist/server/app-render/action-async-storage-instance.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    Object.defineProperty(exports, "actionAsyncStorageInstance", {
      enumerable: true,
      get: function() {
        return actionAsyncStorageInstance;
      }
    });
    var _asynclocalstorage = require_async_local_storage();
    var actionAsyncStorageInstance = (0, _asynclocalstorage.getOrCreateGlobalAsyncLocalStorage)("action-async-storage");
  }
});

// .open-next/middleware/node_modules/next/dist/server/app-render/action-async-storage.external.js
var require_action_async_storage_external = __commonJS({
  ".open-next/middleware/node_modules/next/dist/server/app-render/action-async-storage.external.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    Object.defineProperty(exports, "actionAsyncStorage", {
      enumerable: true,
      get: function() {
        return _actionasyncstorageinstance.actionAsyncStorageInstance;
      }
    });
    var _actionasyncstorageinstance = require_action_async_storage_instance();
  }
});

// .open-next/middleware/node_modules/next/dist/server/app-render/after-task-async-storage-instance.js
var require_after_task_async_storage_instance = __commonJS({
  ".open-next/middleware/node_modules/next/dist/server/app-render/after-task-async-storage-instance.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    Object.defineProperty(exports, "afterTaskAsyncStorageInstance", {
      enumerable: true,
      get: function() {
        return afterTaskAsyncStorageInstance;
      }
    });
    var _asynclocalstorage = require_async_local_storage();
    var afterTaskAsyncStorageInstance = (0, _asynclocalstorage.getOrCreateGlobalAsyncLocalStorage)("after-task-async-storage");
  }
});

// .open-next/middleware/node_modules/next/dist/server/app-render/after-task-async-storage.external.js
var require_after_task_async_storage_external = __commonJS({
  ".open-next/middleware/node_modules/next/dist/server/app-render/after-task-async-storage.external.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    Object.defineProperty(exports, "afterTaskAsyncStorage", {
      enumerable: true,
      get: function() {
        return _aftertaskasyncstorageinstance.afterTaskAsyncStorageInstance;
      }
    });
    var _aftertaskasyncstorageinstance = require_after_task_async_storage_instance();
  }
});

// .open-next/middleware/node_modules/next/dist/server/app-render/work-async-storage-instance.js
var require_work_async_storage_instance = __commonJS({
  ".open-next/middleware/node_modules/next/dist/server/app-render/work-async-storage-instance.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    Object.defineProperty(exports, "workAsyncStorageInstance", {
      enumerable: true,
      get: function() {
        return workAsyncStorageInstance;
      }
    });
    var _asynclocalstorage = require_async_local_storage();
    var workAsyncStorageInstance = (0, _asynclocalstorage.getOrCreateGlobalAsyncLocalStorage)("work-async-storage");
  }
});

// .open-next/middleware/node_modules/next/dist/server/app-render/work-async-storage.external.js
var require_work_async_storage_external = __commonJS({
  ".open-next/middleware/node_modules/next/dist/server/app-render/work-async-storage.external.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    Object.defineProperty(exports, "workAsyncStorage", {
      enumerable: true,
      get: function() {
        return _workasyncstorageinstance.workAsyncStorageInstance;
      }
    });
    var _workasyncstorageinstance = require_work_async_storage_instance();
  }
});

// .open-next/middleware/node_modules/next/dist/server/runtime-reacts.external.js
var require_runtime_reacts_external = __commonJS({
  ".open-next/middleware/node_modules/next/dist/server/runtime-reacts.external.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    function _export(target, all) {
      for (var name in all) Object.defineProperty(target, name, {
        enumerable: true,
        get: all[name]
      });
    }
    _export(exports, {
      getClientReact: function() {
        return getClientReact;
      },
      getServerReact: function() {
        return getServerReact;
      },
      registerClientReact: function() {
        return registerClientReact;
      },
      registerServerReact: function() {
        return registerServerReact;
      }
    });
    var ClientReact = null;
    function registerClientReact(react) {
      ClientReact = react;
    }
    function getClientReact() {
      return ClientReact;
    }
    var ServerReact = null;
    function registerServerReact(react) {
      ServerReact = react;
    }
    function getServerReact() {
      return ServerReact;
    }
  }
});

// node-builtins:node:stream
import * as mod6 from "node:stream";
var require_node_stream = __commonJS({
  "node-builtins:node:stream"(exports, module) {
    module.exports = mod6.default ?? mod6;
  }
});

// .open-next/middleware/.next/server/chunks/[externals]__0t-mnbg8b8ghn._.js
var require_externals_0t_mnbg8b8ghn = __commonJS({
  ".open-next/middleware/.next/server/chunks/[externals]__0t-mnbg8b8ghn._.js"(exports, module) {
    "use strict";
    module.exports = [54799, (e, r, t) => {
      r.exports = e.x("crypto", () => require_node_crypto());
    }, 70406, (e, r, t) => {
      r.exports = e.x("next/dist/compiled/@opentelemetry/api", () => require_api());
    }, 20635, (e, r, t) => {
      r.exports = e.x("next/dist/server/app-render/action-async-storage.external.js", () => require_action_async_storage_external());
    }, 24725, (e, r, t) => {
      r.exports = e.x("next/dist/server/app-render/after-task-async-storage.external.js", () => require_after_task_async_storage_external());
    }, 56704, (e, r, t) => {
      r.exports = e.x("next/dist/server/app-render/work-async-storage.external.js", () => require_work_async_storage_external());
    }, 32319, (e, r, t) => {
      r.exports = e.x("next/dist/server/app-render/work-unit-async-storage.external.js", () => require_work_unit_async_storage_external());
    }, 59043, (e, r, t) => {
      r.exports = e.x("next/dist/server/runtime-reacts.external.js", () => require_runtime_reacts_external());
    }, 81111, (e, r, t) => {
      r.exports = e.x("node:stream", () => require_node_stream());
    }, 14747, (e, r, t) => {
      r.exports = e.x("path", () => require_node_path());
    }];
  }
});

// .open-next/middleware/.next/server/chunks/[turbopack]_runtime.js
var require_turbopack_runtime = __commonJS({
  ".open-next/middleware/.next/server/chunks/[turbopack]_runtime.js"(exports, module) {
    "use strict";
    var RUNTIME_PUBLIC_PATH = "server/chunks/[turbopack]_runtime.js";
    var RELATIVE_ROOT_PATH = "..";
    var ASSET_PREFIX = "/";
    if (typeof __require !== "undefined") {
      try {
        ({ workerData } = require_node_worker_threads());
        if (workerData?.__turbopack_globals__) {
          Object.assign(globalThis, workerData.__turbopack_globals__);
          delete workerData.__turbopack_globals__;
        }
      } catch (_) {
      }
    }
    var workerData;
    var SourceType = /* @__PURE__ */ (function(SourceType2) {
      SourceType2[SourceType2["Runtime"] = 0] = "Runtime";
      SourceType2[SourceType2["Parent"] = 1] = "Parent";
      SourceType2[SourceType2["Update"] = 2] = "Update";
      return SourceType2;
    })(SourceType || {});
    var createModuleWithDirectionFlag = false;
    var REEXPORTED_OBJECTS = /* @__PURE__ */ new WeakMap();
    function Context(module2, exports2) {
      this.m = module2;
      this.e = exports2;
    }
    var contextPrototype = Context.prototype;
    var hasOwnProperty = Object.prototype.hasOwnProperty;
    var toStringTag = typeof Symbol !== "undefined" && Symbol.toStringTag;
    function defineProp(obj, name, options) {
      if (!hasOwnProperty.call(obj, name)) Object.defineProperty(obj, name, options);
    }
    function getOverwrittenModule(moduleCache2, id) {
      let module2 = moduleCache2.get(id);
      if (module2 === void 0) {
        if (createModuleWithDirectionFlag) {
          module2 = createModuleWithDirection(id);
        } else {
          module2 = createModuleObject(id);
        }
        moduleCache2.set(id, module2);
      }
      return module2;
    }
    function createModuleObject(id) {
      return {
        exports: {},
        error: void 0,
        id,
        namespaceObject: void 0
      };
    }
    function createModuleWithDirection(id) {
      return {
        exports: {},
        error: void 0,
        id,
        namespaceObject: void 0,
        parents: [],
        children: []
      };
    }
    var BindingTag_Value = 0;
    var REEXPORT_GROUP_END = 0;
    function esm(exports2, bindings, dynamic) {
      defineProp(exports2, "__esModule", {
        value: true
      });
      if (toStringTag) defineProp(exports2, toStringTag, {
        value: "Module"
      });
      let i = 0;
      while (i < bindings.length) {
        const propName = bindings[i++];
        const tagOrFunction = bindings[i++];
        if (typeof tagOrFunction === "number") {
          if (tagOrFunction === BindingTag_Value) {
            defineProp(exports2, propName, {
              value: bindings[i++],
              enumerable: true,
              writable: false
            });
          } else {
            throw new Error(`unexpected tag: ${tagOrFunction}`);
          }
        } else {
          const getterFn = tagOrFunction;
          if (typeof bindings[i] === "function") {
            const setterFn = bindings[i++];
            defineProp(exports2, propName, {
              get: getterFn,
              set: setterFn,
              enumerable: true
            });
          } else {
            defineProp(exports2, propName, {
              get: getterFn,
              enumerable: true
            });
          }
        }
      }
      if (!dynamic) Object.seal(exports2);
    }
    function esmExport(bindings, id, dynamic) {
      let module2;
      let exports2;
      if (id != null) {
        module2 = getOverwrittenModule(this.c, id);
        exports2 = module2.exports;
      } else {
        module2 = this.m;
        exports2 = this.e;
      }
      module2.namespaceObject = exports2;
      esm(exports2, bindings, dynamic);
    }
    contextPrototype.s = esmExport;
    function esmReexport(list, id) {
      const bindings = [];
      let i = 0;
      while (i < list.length) {
        const head = list[i++];
        const start = i;
        while (i < list.length && list[i] !== REEXPORT_GROUP_END) i++;
        const end = i;
        i++;
        const namespace = typeof head === "string" || typeof head === "number" ? esmImport.call(this, head) : head;
        if (end - start === 1) {
          const pairs = list[start].split(",");
          for (let j = 0; j < pairs.length; j += 2) {
            appendReexportBinding(bindings, pairs[j], namespace, pairs[j + 1]);
          }
        } else {
          for (let j = start; j < end; j += 2) {
            appendReexportBinding(bindings, list[j], namespace, list[j + 1]);
          }
        }
      }
      esmExport.call(this, bindings, id);
    }
    contextPrototype.S = esmReexport;
    function appendReexportBinding(bindings, exportedName, namespace, importedName) {
      const descriptor = Reflect.getOwnPropertyDescriptor(namespace, importedName);
      if (descriptor) {
        if ("value" in descriptor) {
          bindings.push(exportedName, BindingTag_Value, descriptor.value);
          return;
        }
        if (descriptor.get) {
          bindings.push(exportedName, descriptor.get);
          return;
        }
      }
      bindings.push(exportedName, () => namespace[importedName]);
    }
    function ensureDynamicExports(module2, exports2) {
      let reexportedObjects = REEXPORTED_OBJECTS.get(module2);
      if (!reexportedObjects) {
        REEXPORTED_OBJECTS.set(module2, reexportedObjects = []);
        const reexportOwning = (prop) => {
          if (prop !== "default") {
            for (const obj of reexportedObjects) {
              if (hasOwnProperty.call(obj, prop)) return obj;
            }
          }
          return void 0;
        };
        module2.exports = module2.namespaceObject = new Proxy(exports2, {
          get(target, prop) {
            if (hasOwnProperty.call(target, prop) || prop === "default" || prop === "__esModule") {
              return Reflect.get(target, prop);
            }
            const obj = reexportOwning(prop);
            return obj && Reflect.get(obj, prop);
          },
          // The namespace is read-only, like a real esm namespace object. The
          // re-exported modules can still mutate their own exports (exposed live
          // via `get`), but mutating the namespace itself is rejected. Refusing
          // here, rather than forwarding to the extensible target, also prevents an
          // assignment/definition from shadowing a dynamic re-export. It also
          // prevents delete from removing a static export.
          set() {
            return false;
          },
          defineProperty() {
            return false;
          },
          deleteProperty() {
            return false;
          },
          // The `has` trap ensures that `'exportName' in starImports` will reflect
          // the truth of whether a key is exported.
          has(target, prop) {
            if (Reflect.has(target, prop)) return true;
            if (prop === "default" || prop === "__esModule") return false;
            return reexportOwning(prop) !== void 0;
          },
          // ownKeys and getOwnPropertyDescriptor together make the keys enumerable.
          // If a value is returned from `ownKeys` but its property descriptor is
          // not enumerable, it will not be visible to iterator methods.
          // Collectively, they allow code like the following:
          //
          // ```
          // // module.js re-exports dynamic CJS exports
          // export * from './legacyModule.cjs'
          //
          // // from another JS file, reference the re-exported dynamic values
          // import * as Namespace from './module.js'
          // Object.keys(Namespace)
          // ```
          ownKeys(target) {
            const keys = Reflect.ownKeys(target);
            for (const obj of reexportedObjects) {
              for (const key of Reflect.ownKeys(obj)) {
                if (key !== "default" && !keys.includes(key)) keys.push(key);
              }
            }
            return keys;
          },
          getOwnPropertyDescriptor(target, prop) {
            const own = Reflect.getOwnPropertyDescriptor(target, prop);
            if (own || prop === "default" || prop === "__esModule") return own;
            const obj = reexportOwning(prop);
            if (obj) {
              return {
                enumerable: true,
                configurable: true,
                get: () => Reflect.get(obj, prop)
              };
            }
            return void 0;
          }
        });
      }
      return reexportedObjects;
    }
    function dynamicExport(object, id) {
      let module2;
      let exports2;
      if (id != null) {
        module2 = getOverwrittenModule(this.c, id);
        exports2 = module2.exports;
      } else {
        module2 = this.m;
        exports2 = this.e;
      }
      const reexportedObjects = ensureDynamicExports(module2, exports2);
      if (typeof object === "object" && object !== null) {
        reexportedObjects.push(object);
      }
    }
    contextPrototype.j = dynamicExport;
    function exportValue(value, id) {
      let module2;
      if (id != null) {
        module2 = getOverwrittenModule(this.c, id);
      } else {
        module2 = this.m;
      }
      module2.exports = value;
    }
    contextPrototype.v = exportValue;
    function exportNamespace(namespace, id) {
      let module2;
      if (id != null) {
        module2 = getOverwrittenModule(this.c, id);
      } else {
        module2 = this.m;
      }
      module2.exports = module2.namespaceObject = namespace;
    }
    contextPrototype.n = exportNamespace;
    function createGetter(obj, key) {
      return () => obj[key];
    }
    var getProto = Object.getPrototypeOf ? (obj) => Object.getPrototypeOf(obj) : (obj) => obj.__proto__;
    var LEAF_PROTOTYPES = [
      null,
      getProto({}),
      getProto([]),
      getProto(getProto)
    ];
    function interopEsm(raw, ns, allowExportDefault) {
      const bindings = [];
      let defaultLocation = -1;
      for (let current = raw; (typeof current === "object" || typeof current === "function") && !LEAF_PROTOTYPES.includes(current); current = getProto(current)) {
        for (const key of Object.getOwnPropertyNames(current)) {
          bindings.push(key, createGetter(raw, key));
          if (defaultLocation === -1 && key === "default") {
            defaultLocation = bindings.length - 1;
          }
        }
      }
      if (!(allowExportDefault && defaultLocation >= 0)) {
        if (defaultLocation >= 0) {
          bindings.splice(defaultLocation, 1, BindingTag_Value, raw);
        } else {
          bindings.push("default", BindingTag_Value, raw);
        }
      }
      esm(ns, bindings);
      return ns;
    }
    function createNS(raw) {
      if (typeof raw === "function") {
        return function(...args) {
          return raw.apply(this, args);
        };
      } else {
        return /* @__PURE__ */ Object.create(null);
      }
    }
    function esmImport(id) {
      const module2 = getOrInstantiateModuleFromParent(id, this.m);
      if (module2.namespaceObject) return module2.namespaceObject;
      const raw = module2.exports;
      return module2.namespaceObject = interopEsm(raw, createNS(raw), raw && raw.__esModule);
    }
    contextPrototype.i = esmImport;
    function asyncLoader(moduleId) {
      const loader = this.r(moduleId);
      return loader(esmImport.bind(this));
    }
    contextPrototype.A = asyncLoader;
    var runtimeRequire = (
      // @ts-ignore
      typeof __require === "function" ? __require : function require1() {
        throw new Error("Unexpected use of runtime require");
      }
    );
    contextPrototype.t = runtimeRequire;
    function commonJsRequire(id) {
      return getOrInstantiateModuleFromParent(id, this.m).exports;
    }
    contextPrototype.r = commonJsRequire;
    function parseRequest(request) {
      const hashIndex = request.indexOf("#");
      if (hashIndex !== -1) {
        request = request.substring(0, hashIndex);
      }
      const queryIndex = request.indexOf("?");
      if (queryIndex !== -1) {
        request = request.substring(0, queryIndex);
      }
      return request;
    }
    function moduleContext(map) {
      function moduleContext2(id) {
        id = parseRequest(id);
        if (hasOwnProperty.call(map, id)) {
          return map[id].module();
        }
        const e = new Error(`Cannot find module '${id}'`);
        e.code = "MODULE_NOT_FOUND";
        throw e;
      }
      moduleContext2.keys = () => {
        return Object.keys(map);
      };
      moduleContext2.resolve = (id) => {
        id = parseRequest(id);
        if (hasOwnProperty.call(map, id)) {
          return map[id].id();
        }
        const e = new Error(`Cannot find module '${id}'`);
        e.code = "MODULE_NOT_FOUND";
        throw e;
      };
      moduleContext2.import = async (id) => {
        return await moduleContext2(id);
      };
      return moduleContext2;
    }
    contextPrototype.f = moduleContext;
    function installCompressedModuleFactories(chunkModules, offset, moduleFactories2, newModuleId) {
      let i = offset;
      while (i < chunkModules.length) {
        let end = i + 1;
        while (end < chunkModules.length && typeof chunkModules[end] !== "function") {
          end++;
        }
        if (end === chunkModules.length) {
          throw new Error("malformed chunk format, expected a factory function");
        }
        const moduleFactoryFn = chunkModules[end];
        let existingGroupFactory = void 0;
        for (let j = i; j < end; j++) {
          const id = chunkModules[j];
          const existingFactory = moduleFactories2.get(id);
          if (existingFactory) {
            existingGroupFactory = existingFactory;
            break;
          }
        }
        const factoryToInstall = existingGroupFactory ?? moduleFactoryFn;
        let didInstallFactory = false;
        for (let j = i; j < end; j++) {
          const id = chunkModules[j];
          if (!moduleFactories2.has(id)) {
            if (!didInstallFactory) {
              if (factoryToInstall === moduleFactoryFn) {
                applyModuleFactoryName(moduleFactoryFn);
              }
              didInstallFactory = true;
            }
            moduleFactories2.set(id, factoryToInstall);
            newModuleId?.(id);
          }
        }
        i = end + 1;
      }
    }
    var relativeURL = function relativeURL2(inputUrl) {
      const realUrl = new URL(inputUrl, "x:/");
      const values = {};
      for (const key in realUrl) values[key] = realUrl[key];
      values.href = inputUrl;
      values.pathname = inputUrl.replace(/[?#].*/, "");
      values.origin = values.protocol = "";
      values.toString = values.toJSON = (..._args) => inputUrl;
      for (const key in values) Object.defineProperty(this, key, {
        enumerable: true,
        configurable: true,
        value: values[key]
      });
    };
    relativeURL.prototype = URL.prototype;
    contextPrototype.U = relativeURL;
    function invariant(never, computeMessage) {
      throw new Error(`Invariant: ${computeMessage(never)}`);
    }
    function factoryNotAvailableMessage(moduleId, sourceType, sourceData) {
      let instantiationReason;
      switch (sourceType) {
        case 0:
          instantiationReason = `as a runtime entry of chunk ${sourceData}`;
          break;
        case 1:
          instantiationReason = `because it was required from module ${sourceData}`;
          break;
        case 2:
          instantiationReason = "because of an HMR update";
          break;
        default:
          invariant(sourceType, (sourceType2) => `Unknown source type: ${sourceType2}`);
      }
      return `Module ${moduleId} was instantiated ${instantiationReason}, but the module factory is not available.`;
    }
    function placeholderFileUrl(modulePath, root) {
      return `file:///${encodeURIComponent(root ?? "ROOT")}/${modulePath.split("/").map(encodeURIComponent).join("/")}`;
    }
    function requireStub(_moduleId) {
      throw new Error("dynamic usage of require is not supported");
    }
    contextPrototype.z = requireStub;
    contextPrototype.g = globalThis;
    function applyModuleFactoryName(factory) {
      Object.defineProperty(factory, "name", {
        value: "module evaluation"
      });
    }
    async function externalImport(id) {
      let raw;
      try {
        switch (id) {
          case "next/dist/compiled/@vercel/og/index.node.js":
            raw = await Promise.resolve().then(() => (init_throw(), throw_exports));
            break;
          default:
            raw = await import(id);
        }
        ;
      } catch (err) {
        throw new Error(`Failed to load external module ${id}: ${err}`);
      }
      if (raw && raw.__esModule && raw.default && "default" in raw.default) {
        return interopEsm(raw.default, createNS(raw), true);
      }
      return raw;
    }
    contextPrototype.y = externalImport;
    function externalRequire(id, thunk, esm2 = false) {
      let raw;
      try {
        raw = thunk();
      } catch (err) {
        throw new Error(`Failed to load external module ${id}: ${err}`);
      }
      if (!esm2 || raw.__esModule) {
        return raw;
      }
      return interopEsm(raw, createNS(raw), true);
    }
    externalRequire.resolve = (id, options) => {
      return __require.resolve(id, options);
    };
    contextPrototype.x = externalRequire;
    var path3 = require_node_path();
    var relativePathToRuntimeRoot = path3.relative(RUNTIME_PUBLIC_PATH, ".");
    var relativePathToDistRoot = path3.join(relativePathToRuntimeRoot, RELATIVE_ROOT_PATH);
    var RUNTIME_ROOT = path3.resolve(__filename, relativePathToRuntimeRoot);
    var ABSOLUTE_ROOT = path3.resolve(__filename, relativePathToDistRoot);
    function resolveAbsolutePath(modulePath) {
      if (modulePath) {
        return path3.join(ABSOLUTE_ROOT, modulePath);
      }
      return ABSOLUTE_ROOT;
    }
    Context.prototype.P = resolveAbsolutePath;
    function resolveFileUrl(modulePath, root) {
      if (root !== void 0) {
        return placeholderFileUrl(modulePath, root);
      }
      return require_node_url().pathToFileURL(resolveAbsolutePath(modulePath)).href;
    }
    Context.prototype.F = resolveFileUrl;
    process.env.TURBOPACK = "1";
    var url = require_node_url();
    var moduleFactories = /* @__PURE__ */ new Map();
    var moduleCache = /* @__PURE__ */ new Map();
    function resolvePathFromModule(moduleId) {
      const exported = this.r(moduleId);
      const exportedPath = exported?.default ?? exported;
      if (typeof exportedPath !== "string") {
        return exported;
      }
      const strippedAssetPrefix = exportedPath.slice(ASSET_PREFIX.length);
      const resolved = path3.resolve(RUNTIME_ROOT, strippedAssetPrefix);
      return url.pathToFileURL(resolved).href;
    }
    function exportUrl(urlValue, id) {
      exportValue.call(this, urlValue, id);
    }
    function loadRuntimeChunk(sourcePath, chunkData) {
      if (typeof chunkData === "string") {
        loadRuntimeChunkPath(sourcePath, chunkData);
      } else {
        loadRuntimeChunkPath(sourcePath, chunkData.path);
      }
    }
    var loadedChunks = /* @__PURE__ */ new Set();
    var unsupportedLoadChunk = Promise.resolve(void 0);
    var loadedChunk = Promise.resolve(void 0);
    var chunkCache = /* @__PURE__ */ new Map();
    function clearChunkCache() {
      chunkCache.clear();
      loadedChunks.clear();
    }
    function loadRuntimeChunkPath(sourcePath, chunkPath) {
      if (!isJs(chunkPath)) {
        return;
      }
      if (loadedChunks.has(chunkPath)) {
        return;
      }
      try {
        const resolved = path3.resolve(RUNTIME_ROOT, chunkPath);
        const chunkModules = requireChunk(chunkPath);
        installCompressedModuleFactories(chunkModules, 0, moduleFactories);
        loadedChunks.add(chunkPath);
      } catch (cause) {
        let errorMessage = `Failed to load chunk ${chunkPath}`;
        if (sourcePath) {
          errorMessage += ` from runtime for chunk ${sourcePath}`;
        }
        const error2 = new Error(errorMessage, {
          cause
        });
        error2.name = "ChunkLoadError";
        throw error2;
      }
    }
    function loadChunkAsync(chunkData) {
      const chunkPath = typeof chunkData === "string" ? chunkData : chunkData.path;
      if (!isJs(chunkPath)) {
        return unsupportedLoadChunk;
      }
      let entry = chunkCache.get(chunkPath);
      if (entry === void 0) {
        try {
          const resolved = path3.resolve(RUNTIME_ROOT, chunkPath);
          const chunkModules = requireChunk(chunkPath);
          installCompressedModuleFactories(chunkModules, 0, moduleFactories);
          entry = loadedChunk;
        } catch (cause) {
          const errorMessage = `Failed to load chunk ${chunkPath} from module ${this.m.id}`;
          const error2 = new Error(errorMessage, {
            cause
          });
          error2.name = "ChunkLoadError";
          entry = Promise.reject(error2);
        }
        chunkCache.set(chunkPath, entry);
      }
      return entry;
    }
    contextPrototype.l = loadChunkAsync;
    function loadChunkAsyncByUrl(chunkUrl) {
      const path1 = url.fileURLToPath(new URL(chunkUrl, RUNTIME_ROOT));
      return loadChunkAsync.call(this, path1);
    }
    contextPrototype.L = loadChunkAsyncByUrl;
    contextPrototype.w = RUNTIME_ROOT;
    var regexJsUrl = /\.js(?:\?[^#]*)?(?:#.*)?$/;
    function isJs(chunkUrlOrPath) {
      return regexJsUrl.test(chunkUrlOrPath);
    }
    createModuleWithDirectionFlag = true;
    var nodeContextPrototype = Context.prototype;
    nodeContextPrototype.q = exportUrl;
    nodeContextPrototype.M = moduleFactories;
    nodeContextPrototype.c = moduleCache;
    nodeContextPrototype.R = resolvePathFromModule;
    nodeContextPrototype.C = clearChunkCache;
    function instantiateModule(id, sourceType, sourceData) {
      const moduleFactory = moduleFactories.get(id);
      if (typeof moduleFactory !== "function") {
        throw new Error(factoryNotAvailableMessage(id, sourceType, sourceData));
      }
      const module1 = createModuleWithDirection(id);
      const exports2 = module1.exports;
      moduleCache.set(id, module1);
      const context = new Context(module1, exports2);
      try {
        moduleFactory(context, module1, exports2);
      } catch (error2) {
        module1.error = error2;
        throw error2;
      }
      ;
      module1.loaded = true;
      if (module1.namespaceObject && module1.exports !== module1.namespaceObject) {
        interopEsm(module1.exports, module1.namespaceObject);
      }
      return module1;
    }
    function getOrInstantiateModuleFromParent(id, sourceModule) {
      const module1 = moduleCache.get(id);
      if (module1) {
        if (module1.error) {
          throw module1.error;
        }
        return module1;
      }
      return instantiateModule(id, SourceType.Parent, sourceModule.id);
    }
    function instantiateRuntimeModule(chunkPath, moduleId) {
      return instantiateModule(moduleId, SourceType.Runtime, chunkPath);
    }
    function getOrInstantiateRuntimeModule(chunkPath, moduleId) {
      const module1 = moduleCache.get(moduleId);
      if (module1) {
        if (module1.error) {
          throw module1.error;
        }
        return module1;
      }
      return instantiateRuntimeModule(chunkPath, moduleId);
    }
    module.exports = (sourcePath) => ({
      m: (id) => getOrInstantiateRuntimeModule(sourcePath, id),
      c: (chunkData) => loadRuntimeChunk(sourcePath, chunkData)
    });
    function requireChunk(chunkPath) {
      switch (chunkPath) {
        case "server/chunks/[turbopack]_runtime.js":
          return require_turbopack_runtime();
        case "server/chunks/[root-of-the-server]__0elcznlsxdz56._.js":
          return require_root_of_the_server_0elcznlsxdz56();
        case "server/chunks/[externals]__0t-mnbg8b8ghn._.js":
          return require_externals_0t_mnbg8b8ghn();
        default:
          throw new Error(`Not found ${chunkPath}`);
      }
    }
  }
});

// .open-next/middleware/.next/server/middleware.js
var require_middleware = __commonJS({
  ".open-next/middleware/.next/server/middleware.js"(exports, module) {
    var R = require_turbopack_runtime()("server/middleware.js");
    R.c("server/chunks/[externals]__0t-mnbg8b8ghn._.js");
    R.c("server/chunks/[root-of-the-server]__0elcznlsxdz56._.js");
    R.m(89997);
    module.exports = R.m(89997).exports;
  }
});

// node_modules/@opennextjs/aws/dist/core/nodeMiddlewareHandler.js
var nodeMiddlewareHandler_exports = {};
__export(nodeMiddlewareHandler_exports, {
  default: () => middlewareHandler
});
import { Buffer as Buffer4 } from "node:buffer";
import { AsyncLocalStorage as AsyncLocalStorage2 } from "node:async_hooks";
async function middlewareHandler(request) {
  if (!_module) {
    _module = await (await Promise.resolve().then(() => __toESM(require_middleware()))).default;
  }
  const adapterFn = _module.default || _module;
  const result = await adapterFn({
    handler: _module.middleware || _module,
    request,
    page: "middleware"
  });
  globalThis.__openNextAls.getStore()?.pendingPromiseRunner.add(result.waitUntil);
  return result.response;
}
var _module;
var init_nodeMiddlewareHandler = __esm({
  "node_modules/@opennextjs/aws/dist/core/nodeMiddlewareHandler.js"() {
    globalThis.Buffer = Buffer4;
    globalThis.AsyncLocalStorage = AsyncLocalStorage2;
  }
});

// node_modules/@opennextjs/aws/dist/utils/cacheHeaders.js
var CACHE_CONTROL_HEADER = "cache-control";
var OPEN_NEXT_CACHE_HEADER = "x-opennext-cache";
var CACHE_TAGS_HEADER = "x-next-cache-tags";
var ISR_HEADER = "x-isr";
var PRERENDER_REVALIDATE_HEADER = "x-prerender-revalidate";
var NO_STORE_CACHE_CONTROL = "private, no-cache, no-store, max-age=0, must-revalidate";
function fixCacheControlForError(headers, statusCode) {
  if (process.env.OPEN_NEXT_DANGEROUSLY_SET_ERROR_HEADERS === "true") {
    return;
  }
  if (statusCode === 404 || statusCode === 500) {
    headers[CACHE_CONTROL_HEADER] = NO_STORE_CACHE_CONTROL;
  }
}

// node_modules/@opennextjs/aws/dist/utils/promise.js
init_logger();

// node_modules/@opennextjs/aws/dist/utils/requestCache.js
var RequestCache = class {
  _caches = /* @__PURE__ */ new Map();
  /**
   * Returns the Map registered under `key`.
   * If no Map exists yet for that key, a new empty Map is created, stored, and returned.
   * Repeated calls with the same key always return the **same** Map instance.
   */
  getOrCreate(key) {
    let cache = this._caches.get(key);
    if (!cache) {
      cache = /* @__PURE__ */ new Map();
      this._caches.set(key, cache);
    }
    return cache;
  }
};

// node_modules/@opennextjs/aws/dist/utils/promise.js
var DetachedPromise = class {
  resolve;
  reject;
  promise;
  constructor() {
    let resolve;
    let reject;
    this.promise = new Promise((res, rej) => {
      resolve = res;
      reject = rej;
    });
    this.resolve = resolve;
    this.reject = reject;
  }
};
var DetachedPromiseRunner = class {
  promises = [];
  /**
   * Create a deferred promise tracked by this runner.
   *
   * @returns The tracked promise and its resolve/reject functions.
   */
  withResolvers() {
    const detachedPromise = new DetachedPromise();
    this.add(detachedPromise.promise);
    return detachedPromise;
  }
  /**
   * Track background work and handle failures immediately.
   *
   * @param promise Work to await, including work registered during an active drain.
   * @returns Nothing; failures are logged rather than propagated.
   */
  add(promise) {
    this.promises.push(promise.then(() => {
    }, error));
  }
  /**
   * Drain tracked work, including additions made while earlier work is pending.
   *
   * Work started after the drain has settled still needs a new runtime waitUntil.
   * @returns Resolves when all work registered during this drain has settled.
   */
  async await() {
    debug(`Awaiting ${this.promises.length} detached promises`);
    let awaited = 0;
    while (awaited < this.promises.length) {
      const batch = this.promises.slice(awaited);
      awaited = this.promises.length;
      await Promise.all(batch);
    }
  }
};
async function awaitAllDetachedPromise() {
  const store = globalThis.__openNextAls.getStore();
  const promisesToAwait = store?.pendingPromiseRunner.await() ?? Promise.resolve();
  if (store?.waitUntil) {
    store.waitUntil(promisesToAwait);
    return;
  }
  await promisesToAwait;
}
function provideNextAfterProvider() {
  const NEXT_REQUEST_CONTEXT_SYMBOL = /* @__PURE__ */ Symbol.for("@next/request-context");
  const VERCEL_REQUEST_CONTEXT_SYMBOL = /* @__PURE__ */ Symbol.for("@vercel/request-context");
  const nextAfterContext = {
    get: () => {
      const store = globalThis.__openNextAls.getStore();
      return {
        waitUntil: store?.waitUntil ?? ((promise) => store?.pendingPromiseRunner.add(promise))
      };
    }
  };
  globalThis[NEXT_REQUEST_CONTEXT_SYMBOL] = nextAfterContext;
  if (process.env.EMULATE_VERCEL_REQUEST_CONTEXT) {
    globalThis[VERCEL_REQUEST_CONTEXT_SYMBOL] = nextAfterContext;
  }
}
function runWithOpenNextRequestContext({ isISRRevalidation, waitUntil, requestId = Math.random().toString(36) }, fn) {
  return globalThis.__openNextAls.run({
    requestId,
    pendingPromiseRunner: new DetachedPromiseRunner(),
    isISRRevalidation,
    waitUntil,
    writtenTags: /* @__PURE__ */ new Set(),
    requestCache: new RequestCache()
  }, async () => {
    provideNextAfterProvider();
    let result;
    try {
      result = await fn();
    } finally {
      await awaitAllDetachedPromise();
    }
    return result;
  });
}

// node_modules/@opennextjs/aws/dist/adapters/middleware.js
init_logger();

// node_modules/@opennextjs/aws/dist/core/createGenericHandler.js
init_logger();

// node_modules/@opennextjs/aws/dist/core/resolve.js
async function resolveConverter(converter2) {
  if (typeof converter2 === "function") {
    return converter2();
  }
  const m_1 = await Promise.resolve().then(() => (init_edge(), edge_exports));
  return m_1.default;
}
async function resolveWrapper(wrapper) {
  if (typeof wrapper === "function") {
    return wrapper();
  }
  const m_1 = await Promise.resolve().then(() => (init_cloudflare_edge(), cloudflare_edge_exports));
  return m_1.default;
}
async function resolveTagCache(tagCache) {
  if (typeof tagCache === "function") {
    return tagCache();
  }
  const m_1 = await Promise.resolve().then(() => (init_dummy(), dummy_exports));
  return m_1.default;
}
async function resolveQueue(queue) {
  if (typeof queue === "function") {
    return queue();
  }
  const m_1 = await Promise.resolve().then(() => (init_dummy2(), dummy_exports2));
  return m_1.default;
}
async function resolveIncrementalCache(incrementalCache) {
  if (typeof incrementalCache === "function") {
    return incrementalCache();
  }
  const m_1 = await Promise.resolve().then(() => (init_dummy3(), dummy_exports3));
  return m_1.default;
}
async function resolveOriginResolver(originResolver) {
  if (typeof originResolver === "function") {
    return originResolver();
  }
  const m_1 = await Promise.resolve().then(() => (init_pattern_env(), pattern_env_exports));
  return m_1.default;
}
async function resolveAssetResolver(assetResolver) {
  if (typeof assetResolver === "function") {
    return assetResolver();
  }
  const m_1 = await Promise.resolve().then(() => (init_dummy4(), dummy_exports4));
  return m_1.default;
}
async function resolveProxyRequest(proxyRequest) {
  if (typeof proxyRequest === "function") {
    return proxyRequest();
  }
  const m_1 = await Promise.resolve().then(() => (init_fetch(), fetch_exports));
  return m_1.default;
}

// node_modules/@opennextjs/aws/dist/core/createGenericHandler.js
async function createGenericHandler(handler3) {
  const config = await import("./open-next.config.mjs").then((m) => m.default);
  globalThis.openNextConfig = config;
  const handlerConfig = config[handler3.type];
  const override = handlerConfig && "override" in handlerConfig ? handlerConfig.override : void 0;
  const converter2 = await resolveConverter(override?.converter);
  const { name, wrapper } = await resolveWrapper(override?.wrapper);
  debug("Using wrapper", name);
  return wrapper(handler3.handler, converter2);
}

// node_modules/@opennextjs/aws/dist/core/routing/util.js
import crypto2 from "node:crypto";
import { parse as parseQs, stringify as stringifyQs } from "node:querystring";

// node_modules/@opennextjs/aws/dist/adapters/config/index.js
init_logger();
import path from "node:path";
globalThis.__dirname ??= "";
var NEXT_DIR = path.join(__dirname, ".next");
var OPEN_NEXT_DIR = path.join(__dirname, ".open-next");
debug({ NEXT_DIR, OPEN_NEXT_DIR });
var NextConfig = { "env": {}, "webpack": null, "typescript": { "ignoreBuildErrors": false }, "typedRoutes": false, "distDir": ".next", "cleanDistDir": true, "assetPrefix": "", "cacheMaxMemorySize": 52428800, "configOrigin": "next.config.ts", "useFileSystemPublicRoutes": true, "generateEtags": true, "pageExtensions": ["tsx", "ts", "jsx", "js"], "instrumentationClientInject": [], "poweredByHeader": false, "compress": true, "images": { "deviceSizes": [640, 750, 828, 1080, 1200, 1920, 2048, 3840], "imageSizes": [32, 48, 64, 96, 128, 256, 384], "path": "/_next/image", "loader": "default", "loaderFile": "", "domains": [], "disableStaticImages": false, "minimumCacheTTL": 14400, "formats": ["image/webp"], "maximumRedirects": 3, "maximumResponseBody": 5e7, "dangerouslyAllowLocalIP": false, "dangerouslyAllowSVG": false, "contentSecurityPolicy": "script-src 'none'; frame-src 'none'; sandbox;", "contentDispositionType": "attachment", "localPatterns": [{ "pathname": "**", "search": "" }], "remotePatterns": [], "qualities": [75], "unoptimized": true, "customCacheHandler": false }, "devIndicators": { "position": "bottom-left" }, "onDemandEntries": { "maxInactiveAge": 6e4, "pagesBufferLength": 5 }, "basePath": "", "sassOptions": {}, "trailingSlash": false, "i18n": null, "productionBrowserSourceMaps": false, "excludeDefaultMomentLocales": true, "reactProductionProfiling": false, "reactStrictMode": null, "reactMaxHeadersLength": 6e3, "httpAgentOptions": { "keepAlive": true }, "logging": { "serverFunctions": true, "browserToTerminal": "warn" }, "compiler": {}, "expireTime": 31536e3, "staticPageGenerationTimeout": 60, "output": "standalone", "modularizeImports": { "@mui/icons-material": { "transform": "@mui/icons-material/{{member}}" }, "lodash": { "transform": "lodash/{{member}}" } }, "outputFileTracingRoot": "/Users/socrateshadji/Documents/TutorApp", "enablePrerenderSourceMaps": true, "cacheComponents": false, "cacheLife": { "default": { "stale": 300, "revalidate": 900, "expire": 4294967294 }, "seconds": { "stale": 30, "revalidate": 1, "expire": 60 }, "minutes": { "stale": 300, "revalidate": 60, "expire": 3600 }, "hours": { "stale": 300, "revalidate": 3600, "expire": 86400 }, "days": { "stale": 300, "revalidate": 86400, "expire": 604800 }, "weeks": { "stale": 300, "revalidate": 604800, "expire": 2592e3 }, "max": { "stale": 300, "revalidate": 2592e3, "expire": 31536e3 } }, "cacheHandlers": {}, "deprecated": {}, "experimental": { "agentUpgrade": "security", "agentFeedback": false, "coldCacheBadge": false, "collapseAdapterRoutes": true, "devValidationWorker": true, "useSkewCookie": false, "cssChunking": true, "multiZoneDraftMode": false, "appNavFailHandling": false, "parallelRouteMetadata": false, "prerenderEarlyExit": true, "serverMinification": true, "linkNoTouchStart": false, "caseSensitiveRoutes": false, "cachedNavigations": false, "dynamicOnHover": false, "reactBrowserBailout": true, "useOffline": false, "varyParams": true, "optimisticRouting": true, "concurrentRouterQueue": false, "instrumentationClientRouterTransitionEvents": false, "prefetchInlining": { "maxSize": 2048, "maxBundleSize": 10240 }, "preloadEntriesOnStart": true, "clientRouterFilter": true, "clientRouterFilterRedirects": false, "fetchCacheKeyPrefix": "", "proxyPrefetch": "flexible", "optimisticClientCache": true, "manualClientBasePath": false, "cpus": 14, "memoryBasedWorkersCount": false, "imgOptConcurrency": null, "imgOptOperationCache": null, "imgOptTimeoutInSeconds": 7, "imgOptMaxInputPixels": 268402689, "imgOptSequentialRead": null, "imgOptMozjpeg": true, "isrFlushToDisk": true, "workerThreads": false, "optimizeCss": false, "nextScriptWorkers": false, "scrollRestoration": false, "externalDir": false, "devMemoryThresholdRestart": true, "disableOptimizedLoading": false, "gzipSize": true, "craCompat": false, "esmExternals": true, "fullySpecified": false, "swcTraceProfiling": false, "forceSwcTransforms": false, "requestInsights": false, "largePageDataBytes": 128e3, "typedEnv": false, "parallelServerCompiles": false, "parallelServerBuildTraces": false, "ppr": false, "authInterrupts": false, "webpackMemoryOptimizations": false, "optimizeServerReact": true, "strictRouteTypes": false, "useTypeScriptCli": true, "removeUncaughtErrorAndRejectionListeners": false, "validateRSCRequestHeaders": true, "staleTimes": { "dynamic": 0, "static": 300 }, "reactDebugChannel": true, "serverComponentsHmrCache": true, "serverComponentsHmrCancellation": false, "staticGenerationMaxConcurrency": 8, "staticGenerationMinPagesPerWorker": 25, "transitionIndicator": false, "gestureTransition": false, "inlineCss": false, "useCache": false, "useCacheStaticRootParamTracking": false, "globalNotFound": false, "explicitParallelRouteChildren": true, "strictRouteMatching": true, "browserDebugInfoInTerminal": "warn", "lockDistDir": true, "disableResumeDataCacheCompression": false, "proxyClientMaxBodySize": 10485760, "hideLogsAfterAbort": false, "mcpServer": true, "exposeRuntimeErrorsToHMR": false, "turbopackFileSystemCacheForDev": true, "turbopackFileSystemCacheForBuild": true, "turbopackStaleOutputMaxAge": 6048e5, "turbopackInferModuleSideEffects": true, "turbopackPluginRuntimeStrategy": "childProcesses", "turbopackSharedRuntime": true, "turbopackMemoryEvictionMode": "auto", "optimizePackageImports": ["lucide-react", "date-fns", "lodash-es", "ramda", "antd", "react-bootstrap", "ahooks", "@ant-design/icons", "@headlessui/react", "@headlessui-float/react", "@heroicons/react/20/solid", "@heroicons/react/24/solid", "@heroicons/react/24/outline", "@visx/visx", "@tremor/react", "rxjs", "@mui/material", "@mui/icons-material", "recharts", "react-use", "effect", "@effect/schema", "@effect/platform", "@effect/platform-node", "@effect/platform-browser", "@effect/platform-bun", "@effect/sql", "@effect/sql-mssql", "@effect/sql-mysql2", "@effect/sql-pg", "@effect/sql-sqlite-node", "@effect/sql-sqlite-bun", "@effect/sql-sqlite-wasm", "@effect/sql-sqlite-react-native", "@effect/rpc", "@effect/rpc-http", "@effect/typeclass", "@effect/experimental", "@effect/opentelemetry", "@material-ui/core", "@material-ui/icons", "@tabler/icons-react", "mui-core", "react-icons/ai", "react-icons/bi", "react-icons/bs", "react-icons/cg", "react-icons/ci", "react-icons/di", "react-icons/fa", "react-icons/fa6", "react-icons/fc", "react-icons/fi", "react-icons/gi", "react-icons/go", "react-icons/gr", "react-icons/hi", "react-icons/hi2", "react-icons/im", "react-icons/io", "react-icons/io5", "react-icons/lia", "react-icons/lib", "react-icons/lu", "react-icons/md", "react-icons/pi", "react-icons/ri", "react-icons/rx", "react-icons/si", "react-icons/sl", "react-icons/tb", "react-icons/tfi", "react-icons/ti", "react-icons/vsc", "react-icons/wi"], "useCacheTimeout": 54, "instantInsights": { "validationLevel": "warning" }, "trustHostHeader": false, "isExperimentalCompile": false }, "htmlLimitedBots": "[\\w-]+-Google|Google-[\\w-]+|Chrome-Lighthouse|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|Yeti|googleweblight", "bundlePagesRouterDependencies": false, "configFileName": "next.config.ts", "turbopack": { "rules": { "*.css": { "loaders": ["@tailwindcss/turbopack"], "as": "*.css" } }, "root": "/Users/socrateshadji/Documents/TutorApp" }, "repoRoot": "/Users/socrateshadji/Documents/TutorApp", "distDirRoot": ".next" };
var BuildId = "TPWmTLBE0HT4ihSUI3MOx";
var RoutesManifest = { "basePath": "", "rewrites": { "beforeFiles": [], "afterFiles": [], "fallback": [] }, "redirects": [{ "source": "/:path+/", "destination": "/:path+", "internal": true, "priority": true, "statusCode": 308, "regex": "^(?:/((?:[^/]+?)(?:/(?:[^/]+?))*))/$" }], "routes": { "static": [{ "page": "/", "regex": "^/(?:/)?$", "routeKeys": {}, "namedRegex": "^/(?:/)?$" }, { "page": "/_global-error", "regex": "^/_global\\-error(?:/)?$", "routeKeys": {}, "namedRegex": "^/_global\\-error(?:/)?$" }, { "page": "/_not-found", "regex": "^/_not\\-found(?:/)?$", "routeKeys": {}, "namedRegex": "^/_not\\-found(?:/)?$" }, { "page": "/auth/callback", "regex": "^/auth/callback(?:/)?$", "routeKeys": {}, "namedRegex": "^/auth/callback(?:/)?$" }, { "page": "/auth/forgot-password", "regex": "^/auth/forgot\\-password(?:/)?$", "routeKeys": {}, "namedRegex": "^/auth/forgot\\-password(?:/)?$" }, { "page": "/auth/new-password", "regex": "^/auth/new\\-password(?:/)?$", "routeKeys": {}, "namedRegex": "^/auth/new\\-password(?:/)?$" }, { "page": "/auth/sign-in", "regex": "^/auth/sign\\-in(?:/)?$", "routeKeys": {}, "namedRegex": "^/auth/sign\\-in(?:/)?$" }, { "page": "/auth/sign-up", "regex": "^/auth/sign\\-up(?:/)?$", "routeKeys": {}, "namedRegex": "^/auth/sign\\-up(?:/)?$" }, { "page": "/icon.svg", "regex": "^/icon\\.svg(?:/)?$", "routeKeys": {}, "namedRegex": "^/icon\\.svg(?:/)?$" }, { "page": "/payments", "regex": "^/payments(?:/)?$", "routeKeys": {}, "namedRegex": "^/payments(?:/)?$" }, { "page": "/robots.txt", "regex": "^/robots\\.txt(?:/)?$", "routeKeys": {}, "namedRegex": "^/robots\\.txt(?:/)?$" }, { "page": "/schedule", "regex": "^/schedule(?:/)?$", "routeKeys": {}, "namedRegex": "^/schedule(?:/)?$" }, { "page": "/settings", "regex": "^/settings(?:/)?$", "routeKeys": {}, "namedRegex": "^/settings(?:/)?$" }, { "page": "/students", "regex": "^/students(?:/)?$", "routeKeys": {}, "namedRegex": "^/students(?:/)?$" }, { "page": "/today", "regex": "^/today(?:/)?$", "routeKeys": {}, "namedRegex": "^/today(?:/)?$" }, { "page": "/welcome", "regex": "^/welcome(?:/)?$", "routeKeys": {}, "namedRegex": "^/welcome(?:/)?$" }], "dynamic": [{ "page": "/cal/[token]", "regex": "^/cal/([^/]+?)(?:/)?$", "routeKeys": { "nxtPtoken": "nxtPtoken" }, "namedRegex": "^/cal/(?<nxtPtoken>[^/]+?)(?:/)?$" }, { "page": "/files/[id]", "regex": "^/files/([^/]+?)(?:/)?$", "routeKeys": { "nxtPid": "nxtPid" }, "namedRegex": "^/files/(?<nxtPid>[^/]+?)(?:/)?$" }, { "page": "/p/[token]", "regex": "^/p/([^/]+?)(?:/)?$", "routeKeys": { "nxtPtoken": "nxtPtoken" }, "namedRegex": "^/p/(?<nxtPtoken>[^/]+?)(?:/)?$" }, { "page": "/s/[token]", "regex": "^/s/([^/]+?)(?:/)?$", "routeKeys": { "nxtPtoken": "nxtPtoken" }, "namedRegex": "^/s/(?<nxtPtoken>[^/]+?)(?:/)?$" }, { "page": "/s/[token]/files/[id]", "regex": "^/s/([^/]+?)/files/([^/]+?)(?:/)?$", "routeKeys": { "nxtPtoken": "nxtPtoken", "nxtPid": "nxtPid" }, "namedRegex": "^/s/(?<nxtPtoken>[^/]+?)/files/(?<nxtPid>[^/]+?)(?:/)?$" }, { "page": "/students/[id]", "regex": "^/students/([^/]+?)(?:/)?$", "routeKeys": { "nxtPid": "nxtPid" }, "namedRegex": "^/students/(?<nxtPid>[^/]+?)(?:/)?$" }], "data": { "static": [], "dynamic": [] } }, "locales": [] };
var ConfigHeaders = [{ "source": "/:path*", "headers": [{ "key": "X-Content-Type-Options", "value": "nosniff" }, { "key": "X-Frame-Options", "value": "DENY" }, { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" }, { "key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=(), payment=()" }, { "key": "Strict-Transport-Security", "value": "max-age=31536000" }, { "key": "X-Robots-Tag", "value": "noindex, nofollow, noarchive" }], "regex": "^(?:/((?:[^/]+?)(?:/(?:[^/]+?))*))?(?:/)?$" }, { "source": "/(p|s|cal)/:path*", "headers": [{ "key": "Referrer-Policy", "value": "no-referrer" }], "regex": "^(?:/(p|s|cal))(?:/((?:[^/]+?)(?:/(?:[^/]+?))*))?(?:/)?$" }];
var PrerenderManifest = { "version": 4, "routes": { "/": { "routeType": "page", "response": "complete", "compute": "static", "htmlSize": 8295, "experimentalBypassFor": [{ "type": "header", "key": "next-action" }, { "type": "header", "key": "content-type", "value": "multipart/form-data;.*" }], "initialRevalidateSeconds": false, "srcRoute": "/", "dataRoute": "/index.rsc", "allowHeader": ["host", "x-matched-path", "x-prerender-revalidate", "x-prerender-revalidate-if-generated", "x-next-revalidated-tags", "x-next-revalidate-tag-token"] }, "/_global-error": { "routeType": "page", "response": "complete", "compute": "static", "htmlSize": 9274, "experimentalBypassFor": [{ "type": "header", "key": "next-action" }, { "type": "header", "key": "content-type", "value": "multipart/form-data;.*" }], "initialRevalidateSeconds": false, "srcRoute": "/_global-error", "dataRoute": "/_global-error.rsc", "allowHeader": ["host", "x-matched-path", "x-prerender-revalidate", "x-prerender-revalidate-if-generated", "x-next-revalidated-tags", "x-next-revalidate-tag-token"] }, "/_not-found": { "initialStatus": 404, "routeType": "page", "response": "complete", "compute": "static", "htmlSize": 11886, "experimentalBypassFor": [{ "type": "header", "key": "next-action" }, { "type": "header", "key": "content-type", "value": "multipart/form-data;.*" }], "initialRevalidateSeconds": false, "srcRoute": "/_not-found", "dataRoute": "/_not-found.rsc", "allowHeader": ["host", "x-matched-path", "x-prerender-revalidate", "x-prerender-revalidate-if-generated", "x-next-revalidated-tags", "x-next-revalidate-tag-token"] }, "/auth/forgot-password": { "routeType": "page", "response": "complete", "compute": "static", "htmlSize": 20007, "experimentalBypassFor": [{ "type": "header", "key": "next-action" }, { "type": "header", "key": "content-type", "value": "multipart/form-data;.*" }], "initialRevalidateSeconds": false, "srcRoute": "/auth/forgot-password", "dataRoute": "/auth/forgot-password.rsc", "allowHeader": ["host", "x-matched-path", "x-prerender-revalidate", "x-prerender-revalidate-if-generated", "x-next-revalidated-tags", "x-next-revalidate-tag-token"] }, "/auth/new-password": { "routeType": "page", "response": "complete", "compute": "static", "htmlSize": 19939, "experimentalBypassFor": [{ "type": "header", "key": "next-action" }, { "type": "header", "key": "content-type", "value": "multipart/form-data;.*" }], "initialRevalidateSeconds": false, "srcRoute": "/auth/new-password", "dataRoute": "/auth/new-password.rsc", "allowHeader": ["host", "x-matched-path", "x-prerender-revalidate", "x-prerender-revalidate-if-generated", "x-next-revalidated-tags", "x-next-revalidate-tag-token"] }, "/auth/sign-in": { "routeType": "page", "response": "complete", "compute": "static", "htmlSize": 18659, "experimentalBypassFor": [{ "type": "header", "key": "next-action" }, { "type": "header", "key": "content-type", "value": "multipart/form-data;.*" }], "initialRevalidateSeconds": false, "srcRoute": "/auth/sign-in", "dataRoute": "/auth/sign-in.rsc", "allowHeader": ["host", "x-matched-path", "x-prerender-revalidate", "x-prerender-revalidate-if-generated", "x-next-revalidated-tags", "x-next-revalidate-tag-token"] }, "/auth/sign-up": { "routeType": "page", "response": "complete", "compute": "static", "htmlSize": 21248, "experimentalBypassFor": [{ "type": "header", "key": "next-action" }, { "type": "header", "key": "content-type", "value": "multipart/form-data;.*" }], "initialRevalidateSeconds": false, "srcRoute": "/auth/sign-up", "dataRoute": "/auth/sign-up.rsc", "allowHeader": ["host", "x-matched-path", "x-prerender-revalidate", "x-prerender-revalidate-if-generated", "x-next-revalidated-tags", "x-next-revalidate-tag-token"] }, "/icon.svg": { "initialHeaders": { "cache-control": "public, max-age=0, must-revalidate", "content-type": "image/svg+xml", "x-next-cache-tags": "_N_T_/layout,_N_T_/icon.svg/layout,_N_T_/icon.svg/route,_N_T_/icon.svg" }, "routeType": "route", "response": "complete", "compute": "static", "experimentalBypassFor": [{ "type": "header", "key": "next-action" }, { "type": "header", "key": "content-type", "value": "multipart/form-data;.*" }], "initialRevalidateSeconds": false, "srcRoute": "/icon.svg", "dataRoute": null, "allowHeader": ["host", "x-matched-path", "x-prerender-revalidate", "x-prerender-revalidate-if-generated", "x-next-revalidated-tags", "x-next-revalidate-tag-token"] }, "/robots.txt": { "initialHeaders": { "cache-control": "public, max-age=0, must-revalidate", "content-type": "text/plain", "x-next-cache-tags": "_N_T_/layout,_N_T_/robots.txt/layout,_N_T_/robots.txt/route,_N_T_/robots.txt" }, "routeType": "route", "response": "complete", "compute": "static", "experimentalBypassFor": [{ "type": "header", "key": "next-action" }, { "type": "header", "key": "content-type", "value": "multipart/form-data;.*" }], "initialRevalidateSeconds": false, "srcRoute": "/robots.txt", "dataRoute": null, "allowHeader": ["host", "x-matched-path", "x-prerender-revalidate", "x-prerender-revalidate-if-generated", "x-next-revalidated-tags", "x-next-revalidate-tag-token"] } }, "dynamicRoutes": {}, "notFoundRoutes": [], "preview": { "previewModeId": "909a373500281b50edac8be31d107bc5", "previewModeSigningKey": "27e8de013831e078345672969348449a3c49127fe0069f6dc43fbbde51be7abd", "previewModeEncryptionKey": "03357663fc584d4818de721f6e5d048d7e969aac0cb7842e82d753e34288f366" } };
var MiddlewareManifest = { "version": 3, "middleware": {}, "sortedMiddleware": [], "functions": {} };
var AppPathsManifest = { "/(app)/payments/page": "app/(app)/payments/page.js", "/(app)/schedule/page": "app/(app)/schedule/page.js", "/(app)/settings/page": "app/(app)/settings/page.js", "/(app)/students/[id]/page": "app/(app)/students/[id]/page.js", "/(app)/students/page": "app/(app)/students/page.js", "/(app)/today/page": "app/(app)/today/page.js", "/_global-error/page": "app/_global-error/page.js", "/_not-found/page": "app/_not-found/page.js", "/auth/callback/route": "app/auth/callback/route.js", "/auth/forgot-password/page": "app/auth/forgot-password/page.js", "/auth/new-password/page": "app/auth/new-password/page.js", "/auth/sign-in/page": "app/auth/sign-in/page.js", "/auth/sign-up/page": "app/auth/sign-up/page.js", "/cal/[token]/route": "app/cal/[token]/route.js", "/files/[id]/route": "app/files/[id]/route.js", "/icon.svg/route": "app/icon.svg/route.js", "/p/[token]/page": "app/p/[token]/page.js", "/page": "app/page.js", "/robots.txt/route": "app/robots.txt/route.js", "/s/[token]/files/[id]/route": "app/s/[token]/files/[id]/route.js", "/s/[token]/page": "app/s/[token]/page.js", "/welcome/page": "app/welcome/page.js" };
var AppPathRoutesManifest = { "/(app)/payments/page": "/payments", "/(app)/schedule/page": "/schedule", "/(app)/settings/page": "/settings", "/(app)/students/[id]/page": "/students/[id]", "/(app)/students/page": "/students", "/(app)/today/page": "/today", "/_global-error/page": "/_global-error", "/_not-found/page": "/_not-found", "/auth/callback/route": "/auth/callback", "/auth/forgot-password/page": "/auth/forgot-password", "/auth/new-password/page": "/auth/new-password", "/auth/sign-in/page": "/auth/sign-in", "/auth/sign-up/page": "/auth/sign-up", "/cal/[token]/route": "/cal/[token]", "/files/[id]/route": "/files/[id]", "/icon.svg/route": "/icon.svg", "/p/[token]/page": "/p/[token]", "/page": "/", "/robots.txt/route": "/robots.txt", "/s/[token]/files/[id]/route": "/s/[token]/files/[id]", "/s/[token]/page": "/s/[token]", "/welcome/page": "/welcome" };
var FunctionsConfigManifest = { "version": 1, "functions": { "/_middleware": { "runtime": "nodejs", "matchers": [{ "regexp": "^(?:\\/(_next\\/data\\/[^/]{1,}))?(?:\\/((?!_next\\/static|_next\\/image|favicon.ico|robots.txt|manifest.webmanifest|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*))(\\.json|\\.rsc|\\.segments\\/.+\\.segment\\.rsc)?[\\/#\\?]?$", "originalSource": "/((?!_next/static|_next/image|favicon.ico|robots.txt|manifest.webmanifest|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)" }] } } };
var PagesManifest = { "/404": "pages/404.html", "/500": "pages/500.html" };
process.env.NEXT_BUILD_ID = BuildId;
process.env.OPEN_NEXT_BUILD_ID = "TPWmTLBE0HT4ihSUI3MOx";
process.env.NEXT_PREVIEW_MODE_ID = PrerenderManifest?.preview?.previewModeId;

// node_modules/@opennextjs/aws/dist/http/openNextResponse.js
init_logger();
import { Transform } from "node:stream";
init_util();

// node_modules/@opennextjs/aws/dist/core/routing/util.js
init_util();
init_logger();
import { ReadableStream as ReadableStream3 } from "node:stream/web";

// node_modules/@opennextjs/aws/dist/utils/binary.js
var commonBinaryMimeTypes = /* @__PURE__ */ new Set([
  "application/octet-stream",
  // Docs
  "application/epub+zip",
  "application/msword",
  "application/pdf",
  "application/rtf",
  "application/vnd.amazon.ebook",
  "application/vnd.ms-excel",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  // Fonts
  "font/otf",
  "font/woff",
  "font/woff2",
  // Images
  "image/bmp",
  "image/gif",
  "image/jpeg",
  "image/png",
  "image/tiff",
  "image/vnd.microsoft.icon",
  "image/webp",
  // Audio
  "audio/3gpp",
  "audio/aac",
  "audio/basic",
  "audio/flac",
  "audio/mpeg",
  "audio/ogg",
  "audio/wavaudio/webm",
  "audio/x-aiff",
  "audio/x-midi",
  "audio/x-wav",
  // Video
  "video/3gpp",
  "video/mp2t",
  "video/mpeg",
  "video/ogg",
  "video/quicktime",
  "video/webm",
  "video/x-msvideo",
  // Archives
  "application/java-archive",
  "application/vnd.apple.installer+xml",
  "application/x-7z-compressed",
  "application/x-apple-diskimage",
  "application/x-bzip",
  "application/x-bzip2",
  "application/x-gzip",
  "application/x-java-archive",
  "application/x-rar-compressed",
  "application/x-tar",
  "application/x-zip",
  "application/zip",
  // Serialized data
  "application/x-protobuf"
]);
function isBinaryContentType(contentType) {
  if (!contentType)
    return false;
  const value = contentType.split(";")[0];
  return commonBinaryMimeTypes.has(value);
}

// node_modules/@opennextjs/aws/dist/core/routing/i18n/index.js
init_stream();
init_logger();

// node_modules/@opennextjs/aws/dist/core/routing/i18n/accept-header.js
function parse(raw, preferences, options) {
  const lowers = /* @__PURE__ */ new Map();
  const header = raw.replace(/[ \t]/g, "");
  if (preferences) {
    let pos = 0;
    for (const preference of preferences) {
      const lower = preference.toLowerCase();
      lowers.set(lower, { orig: preference, pos: pos++ });
      if (options.prefixMatch) {
        const parts2 = lower.split("-");
        while (parts2.pop(), parts2.length > 0) {
          const joined = parts2.join("-");
          if (!lowers.has(joined)) {
            lowers.set(joined, { orig: preference, pos: pos++ });
          }
        }
      }
    }
  }
  const parts = header.split(",");
  const selections = [];
  const map = /* @__PURE__ */ new Set();
  for (let i = 0; i < parts.length; ++i) {
    const part = parts[i];
    if (!part) {
      continue;
    }
    const params = part.split(";");
    if (params.length > 2) {
      throw new Error(`Invalid ${options.type} header`);
    }
    const token = params[0].toLowerCase();
    if (!token) {
      throw new Error(`Invalid ${options.type} header`);
    }
    const selection = { token, pos: i, q: 1 };
    if (preferences && lowers.has(token)) {
      selection.pref = lowers.get(token).pos;
    }
    map.add(selection.token);
    if (params.length === 2) {
      const q = params[1];
      const [key, value] = q.split("=");
      if (!value || key !== "q" && key !== "Q") {
        throw new Error(`Invalid ${options.type} header`);
      }
      const score = Number.parseFloat(value);
      if (score === 0) {
        continue;
      }
      if (Number.isFinite(score) && score <= 1 && score >= 1e-3) {
        selection.q = score;
      }
    }
    selections.push(selection);
  }
  selections.sort((a, b) => {
    if (b.q !== a.q) {
      return b.q - a.q;
    }
    if (b.pref !== a.pref) {
      if (a.pref === void 0) {
        return 1;
      }
      if (b.pref === void 0) {
        return -1;
      }
      return a.pref - b.pref;
    }
    return a.pos - b.pos;
  });
  const values = selections.map((selection) => selection.token);
  if (!preferences || !preferences.length) {
    return values;
  }
  const preferred = [];
  for (const selection of values) {
    if (selection === "*") {
      for (const [preference, value] of lowers) {
        if (!map.has(preference)) {
          preferred.push(value.orig);
        }
      }
    } else {
      const lower = selection.toLowerCase();
      if (lowers.has(lower)) {
        preferred.push(lowers.get(lower).orig);
      }
    }
  }
  return preferred;
}
function acceptLanguage(header = "", preferences) {
  return parse(header, preferences, {
    type: "accept-language",
    prefixMatch: true
  })[0] || void 0;
}

// node_modules/@opennextjs/aws/dist/core/routing/i18n/index.js
function isLocalizedPath(path3) {
  return NextConfig.i18n?.locales.includes(path3.split("/")[1].toLowerCase()) ?? false;
}
function getLocaleFromCookie(cookies) {
  const i18n = NextConfig.i18n;
  const nextLocale = cookies.NEXT_LOCALE?.toLowerCase();
  return nextLocale ? i18n?.locales.find((locale) => nextLocale === locale.toLowerCase()) : void 0;
}
function detectDomainLocale({ hostname, detectedLocale }) {
  const i18n = NextConfig.i18n;
  const domains = i18n?.domains;
  if (!domains) {
    return;
  }
  const lowercasedLocale = detectedLocale?.toLowerCase();
  for (const domain of domains) {
    const domainHostname = domain.domain.split(":", 1)[0].toLowerCase();
    if (hostname === domainHostname || lowercasedLocale === domain.defaultLocale.toLowerCase() || domain.locales?.some((locale) => lowercasedLocale === locale.toLowerCase())) {
      return domain;
    }
  }
}
function detectLocale(internalEvent, i18n) {
  const domainLocale = detectDomainLocale({
    hostname: internalEvent.headers.host
  });
  if (i18n.localeDetection === false) {
    return domainLocale?.defaultLocale ?? i18n.defaultLocale;
  }
  const cookiesLocale = getLocaleFromCookie(internalEvent.cookies);
  const preferredLocale = acceptLanguage(internalEvent.headers["accept-language"], i18n?.locales);
  debug({
    cookiesLocale,
    preferredLocale,
    defaultLocale: i18n.defaultLocale,
    domainLocale
  });
  return domainLocale?.defaultLocale ?? cookiesLocale ?? preferredLocale ?? i18n.defaultLocale;
}
function localizePath(internalEvent) {
  const i18n = NextConfig.i18n;
  if (!i18n) {
    return internalEvent.rawPath;
  }
  if (isLocalizedPath(internalEvent.rawPath)) {
    return internalEvent.rawPath;
  }
  const detectedLocale = detectLocale(internalEvent, i18n);
  return `/${detectedLocale}${internalEvent.rawPath}`;
}
function handleLocaleRedirect(internalEvent) {
  const i18n = NextConfig.i18n;
  if (!i18n || i18n.localeDetection === false || internalEvent.rawPath !== "/") {
    return false;
  }
  const preferredLocale = acceptLanguage(internalEvent.headers["accept-language"], i18n?.locales);
  const detectedLocale = detectLocale(internalEvent, i18n);
  const domainLocale = detectDomainLocale({
    hostname: internalEvent.headers.host
  });
  const preferredDomain = detectDomainLocale({
    detectedLocale: preferredLocale
  });
  if (domainLocale && preferredDomain) {
    const isPDomain = preferredDomain.domain === domainLocale.domain;
    const isPLocale = preferredDomain.defaultLocale === preferredLocale;
    if (!isPDomain || !isPLocale) {
      const scheme = `http${preferredDomain.http ? "" : "s"}`;
      const rlocale = isPLocale ? "" : preferredLocale;
      return {
        type: "core",
        statusCode: 307,
        headers: {
          Location: `${scheme}://${preferredDomain.domain}/${rlocale}`
        },
        body: emptyReadableStream(),
        isBase64Encoded: false
      };
    }
  }
  const defaultLocale = domainLocale?.defaultLocale ?? i18n.defaultLocale;
  if (detectedLocale.toLowerCase() !== defaultLocale.toLowerCase()) {
    const nextUrl = constructNextUrl(internalEvent.url, `/${detectedLocale}${NextConfig.trailingSlash ? "/" : ""}`);
    const queryString = convertToQueryString(internalEvent.query);
    return {
      type: "core",
      statusCode: 307,
      headers: {
        Location: `${nextUrl}${queryString}`
      },
      body: emptyReadableStream(),
      isBase64Encoded: false
    };
  }
  return false;
}

// node_modules/@opennextjs/aws/dist/core/routing/queue.js
function generateShardId(rawPath, maxConcurrency, prefix) {
  let a = cyrb128(rawPath);
  let t = a += 1831565813;
  t = Math.imul(t ^ t >>> 15, t | 1);
  t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  const randomFloat = ((t ^ t >>> 14) >>> 0) / 4294967296;
  const randomInt = Math.floor(randomFloat * maxConcurrency);
  return `${prefix}-${randomInt}`;
}
function generateMessageGroupId(rawPath) {
  const maxConcurrency = Number.parseInt(process.env.MAX_REVALIDATE_CONCURRENCY ?? "10");
  return generateShardId(rawPath, maxConcurrency, "revalidate");
}
function cyrb128(str) {
  let h1 = 1779033703;
  let h2 = 3144134277;
  let h3 = 1013904242;
  let h4 = 2773480762;
  for (let i = 0, k; i < str.length; i++) {
    k = str.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ h1 >>> 18, 597399067);
  h2 = Math.imul(h4 ^ h2 >>> 22, 2869860233);
  h3 = Math.imul(h1 ^ h3 >>> 17, 951274213);
  h4 = Math.imul(h2 ^ h4 >>> 19, 2716044179);
  h1 ^= h2 ^ h3 ^ h4, h2 ^= h1, h3 ^= h1, h4 ^= h1;
  return h1 >>> 0;
}

// node_modules/@opennextjs/aws/dist/core/routing/util.js
function isExternal(url, host) {
  if (!url)
    return false;
  const pattern = /^https?:\/\//;
  if (!pattern.test(url))
    return false;
  if (host) {
    try {
      const parsedUrl = new URL(url);
      return parsedUrl.host !== host;
    } catch {
      return !url.includes(host);
    }
  }
  return true;
}
function convertFromQueryString(query) {
  if (query === "")
    return {};
  return getQueryFromIterator(new URLSearchParams(query).entries());
}
function getUrlParts(url, isExternal2) {
  const hashIndex = url.indexOf("#");
  const hash = hashIndex === -1 ? "" : url.slice(hashIndex);
  const urlWithoutHash = hashIndex === -1 ? url : url.slice(0, hashIndex);
  if (!isExternal2) {
    const regex2 = /\/([^?]*)\??(.*)/;
    const match3 = urlWithoutHash.match(regex2);
    return {
      hostname: "",
      pathname: urlWithoutHash.startsWith("/") ? `/${match3?.[1] ?? ""}` : "",
      protocol: "",
      queryString: match3?.[2] ?? "",
      hash
    };
  }
  const regex = /^(https?:)\/\/?([^\/\s?]+)(\/[^?]*)?(\?.*)?/;
  const match2 = urlWithoutHash.match(regex);
  if (!match2) {
    throw new Error(`Invalid external URL: ${url}`);
  }
  return {
    protocol: match2[1] ?? "https:",
    hostname: match2[2],
    pathname: match2[3] ?? "",
    queryString: match2[4]?.slice(1) ?? "",
    hash
  };
}
function constructNextUrl(baseUrl, path3) {
  const nextBasePath = NextConfig.basePath ?? "";
  const url = new URL(`${nextBasePath}${path3}`, baseUrl);
  return url.href;
}
function convertToQueryString(query) {
  const searchParams = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.forEach((entry) => searchParams.append(key, entry));
    } else {
      searchParams.append(key, value);
    }
  });
  const queryString = searchParams.toString();
  return queryString ? `?${queryString}` : "";
}
function getMiddlewareMatch(middlewareManifest2, functionsManifest) {
  if (functionsManifest?.functions?.["/_middleware"]) {
    return functionsManifest.functions["/_middleware"].matchers?.map(({ regexp }) => new RegExp(regexp)) ?? [/.*/];
  }
  const rootMiddleware = middlewareManifest2.middleware["/"];
  if (!rootMiddleware?.matchers)
    return [];
  return rootMiddleware.matchers.map(({ regexp }) => new RegExp(regexp));
}
function escapeRegex(str, { isPath } = {}) {
  const result = str.replaceAll("(.)", "_\xB51_").replaceAll("(..)", "_\xB52_").replaceAll("(...)", "_\xB53_");
  return isPath ? result : result.replaceAll("+", "_\xB54_");
}
function unescapeRegex(str) {
  return str.replaceAll("_\xB51_", "(.)").replaceAll("_\xB52_", "(..)").replaceAll("_\xB53_", "(...)").replaceAll("_\xB54_", "+");
}
function convertBodyToReadableStream(method, body) {
  if (method === "GET" || method === "HEAD")
    return void 0;
  if (!body)
    return void 0;
  return new ReadableStream3({
    start(controller) {
      controller.enqueue(body);
      controller.close();
    }
  });
}
function normalizeLocationHeader(location2, baseUrl, encodeQuery = false) {
  if (!URL.canParse(location2)) {
    return location2;
  }
  const locationURL = new URL(location2);
  const origin = new URL(baseUrl).origin;
  let search = locationURL.search;
  if (encodeQuery && search) {
    search = `?${stringifyQs(parseQs(search.slice(1)))}`;
  }
  const href = `${locationURL.origin}${locationURL.pathname}${search}${locationURL.hash}`;
  if (locationURL.origin === origin) {
    return href.slice(origin.length);
  }
  return href;
}

// node_modules/@opennextjs/aws/dist/core/routingHandler.js
init_logger();

// node_modules/@opennextjs/aws/dist/core/routing/cacheInterceptor.js
import { createHash as createHash3 } from "node:crypto";

// node_modules/@opennextjs/aws/dist/utils/normalize-path.js
import path2 from "node:path";
function normalizeRepeatedSlashes(url) {
  const urlNoQuery = url.host + url.pathname;
  return `${url.protocol}//${urlNoQuery.replace(/\\/g, "/").replace(/\/\/+/g, "/")}${url.search}`;
}
function escapePathDelimiters(segment, escapeEncoded) {
  return segment.replace(new RegExp(`([/#?]${escapeEncoded ? "|%(2f|23|3f|5c)" : ""})`, "gi"), (char) => encodeURIComponent(char));
}
function decodePathParams(pathname) {
  return pathname.split("/").map((segment) => escapePathDelimiters(decodeURIComponent(segment), true)).join("/");
}

// node_modules/@opennextjs/aws/dist/core/routing/cacheInterceptor.js
init_stream();

// node_modules/@opennextjs/aws/dist/utils/cache.js
init_logger();
import { Buffer as Buffer3 } from "node:buffer";
import { createHash } from "node:crypto";

// node_modules/@opennextjs/aws/dist/utils/semver.js
function compareSemver(v1, operator, v2) {
  let versionDiff = 0;
  if (v1 === "latest") {
    versionDiff = 1;
  } else {
    if (/^[^\d]/.test(v1)) {
      v1 = v1.substring(1);
    }
    if (/^[^\d]/.test(v2)) {
      v2 = v2.substring(1);
    }
    const [major1, minor1 = 0, patch1 = 0] = v1.split(".").map(Number);
    const [major2, minor2 = 0, patch2 = 0] = v2.split(".").map(Number);
    if (Number.isNaN(major1) || Number.isNaN(major2)) {
      throw new Error("The major version is required.");
    }
    if (major1 !== major2) {
      versionDiff = major1 - major2;
    } else if (minor1 !== minor2) {
      versionDiff = minor1 - minor2;
    } else if (patch1 !== patch2) {
      versionDiff = patch1 - patch2;
    }
  }
  switch (operator) {
    case "=":
      return versionDiff === 0;
    case ">=":
      return versionDiff >= 0;
    case "<=":
      return versionDiff <= 0;
    case ">":
      return versionDiff > 0;
    case "<":
      return versionDiff < 0;
    default:
      throw new Error(`Unsupported operator: ${operator}`);
  }
}

// node_modules/@opennextjs/aws/dist/utils/cache.js
async function isStale(key, tags, lastModified) {
  if (!compareSemver(globalThis.nextVersion, ">=", "16.0.0")) {
    return false;
  }
  if (globalThis.openNextConfig.dangerous?.disableTagCache) {
    return false;
  }
  if (globalThis.tagCache.mode === "nextMode") {
    return tags.length === 0 ? false : await globalThis.tagCache.isStale?.(tags, lastModified) ?? false;
  }
  return await globalThis.tagCache.isStale?.(key, lastModified) ?? false;
}
async function hasBeenRevalidated(key, tags, cacheEntry) {
  if (globalThis.openNextConfig.dangerous?.disableTagCache) {
    return false;
  }
  const value = cacheEntry.value;
  if (!value) {
    return true;
  }
  if ("type" in cacheEntry && cacheEntry.type === "page") {
    return false;
  }
  const lastModified = cacheEntry.lastModified ?? Date.now();
  if (globalThis.tagCache.mode === "nextMode") {
    return tags.length === 0 ? false : await globalThis.tagCache.hasBeenRevalidated(tags, lastModified);
  }
  const _lastModified = await globalThis.tagCache.getLastModified(key, lastModified);
  return _lastModified === -1;
}
function getTagsFromValue(value) {
  if (!value) {
    return [];
  }
  try {
    const cacheTags = value.meta?.headers?.[CACHE_TAGS_HEADER]?.split(",") ?? [];
    delete value.meta?.headers?.[CACHE_TAGS_HEADER];
    return cacheTags;
  } catch (e) {
    return [];
  }
}

// node_modules/@opennextjs/aws/dist/utils/routeCacheKey.js
import { createHash as createHash2 } from "node:crypto";
var ROUTE_CACHE_DIRECTORY = "route-cache";
var DYNAMIC_ROUTE_REGEX = /\/\[[^/]+?\](?=\/|$)/;
function useRouteCacheKeys(nextVersion) {
  return compareSemver(nextVersion, ">=", "15.5.27") && compareSemver(nextVersion, "<", "16.0.0") || compareSemver(nextVersion, ">=", "16.3.8");
}
function normalizePagePath(page) {
  if (/^\/index(\/|$)/.test(page) && !DYNAMIC_ROUTE_REGEX.test(page)) {
    return `/index${page}`;
  }
  if (page === "/") {
    return "/index";
  }
  return page.startsWith("/") ? page : `/${page}`;
}
function normalizeAppPath(entry) {
  const pathname = entry.split("/").reduce((acc, segment, index, segments) => {
    if (!segment)
      return acc;
    if (segment.startsWith("(") && segment.endsWith(")"))
      return acc;
    if (segment.startsWith("@"))
      return acc;
    if ((segment === "page" || segment === "route") && index === segments.length - 1) {
      return acc;
    }
    return `${acc}/${segment}`;
  }, "");
  return pathname === "" ? "/" : pathname;
}
function compareAppPaths(a, b) {
  const aHasSlot = a.includes("/@");
  const bHasSlot = b.includes("/@");
  if (aHasSlot && !bHasSlot)
    return -1;
  if (!aHasSlot && bHasSlot)
    return 1;
  return a.localeCompare(b);
}
function selectAppPageEntry(route, appPaths) {
  let entry;
  for (const appPath of appPaths) {
    if (normalizeAppPath(appPath).replace(/%5F/g, "_") !== route)
      continue;
    if (entry === void 0 || compareAppPaths(entry, appPath) < 0) {
      entry = appPath;
    }
  }
  return entry;
}
function getRouteCacheOwner(sourceRoute, { appPaths, pagesManifest }) {
  const appEntry = selectAppPageEntry(sourceRoute, appPaths);
  if (appEntry) {
    return {
      kind: appEntry.endsWith("/route") ? "APP_ROUTE" : "APP_PAGE",
      sourceRoute: appEntry
    };
  }
  if (Object.hasOwn(pagesManifest, sourceRoute)) {
    return { kind: "PAGES", sourceRoute };
  }
  return void 0;
}
function normalizeLocalePath(pathname, locales) {
  const segment = pathname.split("/", 2)[1]?.toLowerCase();
  const locale = locales?.find((l) => l.toLowerCase() === segment);
  if (!locale) {
    return pathname;
  }
  return pathname.slice(locale.length + 1) || "/";
}
function getDynamicRouteCachePathname(pathname, locales) {
  if (normalizeLocalePath(pathname, locales) !== "/index") {
    return pathname;
  }
  return pathname.slice(0, -"/index".length) || "/";
}
function getPrerenderRouteCacheKey(pathname, manifests) {
  const { routes, dynamicRoutes } = manifests.prerenderManifest;
  const prerender = Object.hasOwn(routes, pathname) ? routes[pathname] : void 0;
  const fallback = !prerender && Object.hasOwn(dynamicRoutes, pathname) ? dynamicRoutes[pathname] : void 0;
  if (!prerender && !fallback) {
    return void 0;
  }
  const sourceRoute = prerender ? prerender.srcRoute : fallback?.fallbackSourceRoute ?? pathname;
  let owner;
  if (sourceRoute) {
    owner = getRouteCacheOwner(sourceRoute, manifests);
  } else {
    owner = getRouteCacheOwner(pathname, manifests);
    if (!owner && manifests.locales?.length) {
      const pagesOwner = getRouteCacheOwner(normalizeLocalePath(pathname, manifests.locales), manifests);
      owner = pagesOwner?.kind === "PAGES" ? pagesOwner : void 0;
    }
  }
  return owner ? getRouteCacheKey(pathname, owner) : void 0;
}
function getRouteCacheKey(pathname, owner) {
  const source = createHash2("sha256").update(owner.sourceRoute).digest("hex");
  return `/${ROUTE_CACHE_DIRECTORY}/${owner.kind}/${source}/$${normalizePagePath(pathname)}`;
}

// node_modules/@opennextjs/aws/dist/core/routing/cacheInterceptor.js
init_logger();

// node_modules/@opennextjs/aws/dist/core/routing/routeMatcher.js
var optionalLocalePrefixRegex = `^/(?:${RoutesManifest.locales.map((locale) => `${locale}/?`).join("|")})?`;
var optionalBasepathPrefixRegex = RoutesManifest.basePath ? `^${RoutesManifest.basePath}/?` : "^/";
var optionalPrefix = optionalLocalePrefixRegex.replace("^/", optionalBasepathPrefixRegex);
function routeMatcher(routeDefinitions) {
  const regexp = routeDefinitions.map((route) => ({
    page: route.page,
    regexp: new RegExp(route.regex.replace("^/", optionalPrefix))
  }));
  const appPathsSet = /* @__PURE__ */ new Set();
  const routePathsSet = /* @__PURE__ */ new Set();
  for (const [k, v] of Object.entries(AppPathRoutesManifest)) {
    if (k.endsWith("page")) {
      appPathsSet.add(v);
    } else if (k.endsWith("route")) {
      routePathsSet.add(v);
    }
  }
  return function matchRoute(path3) {
    const foundRoutes = regexp.filter((route) => route.regexp.test(path3));
    return foundRoutes.map((foundRoute) => {
      let routeType = "page";
      if (appPathsSet.has(foundRoute.page)) {
        routeType = "app";
      } else if (routePathsSet.has(foundRoute.page)) {
        routeType = "route";
      }
      return {
        route: foundRoute.page,
        type: routeType
      };
    });
  };
}
var staticRouteMatcher = routeMatcher([
  ...RoutesManifest.routes.static,
  ...getStaticAPIRoutes()
]);
var dynamicRouteMatcher = routeMatcher(RoutesManifest.routes.dynamic);
function getStaticAPIRoutes() {
  const createRouteDefinition = (route) => ({
    page: route,
    regex: `^${route}(?:/)?$`
  });
  const dynamicRoutePages = new Set(RoutesManifest.routes.dynamic.map(({ page }) => page));
  const pagesStaticAPIRoutes = Object.keys(PagesManifest).filter((route) => route.startsWith("/api/") && !dynamicRoutePages.has(route)).map(createRouteDefinition);
  const appPathsStaticAPIRoutes = Object.values(AppPathRoutesManifest).filter((route) => (route.startsWith("/api/") || route === "/api") && !dynamicRoutePages.has(route)).map(createRouteDefinition);
  return [...pagesStaticAPIRoutes, ...appPathsStaticAPIRoutes];
}

// node_modules/@opennextjs/aws/dist/core/routing/cacheInterceptor.js
var CACHE_ONE_YEAR = 60 * 60 * 24 * 365;
var CACHE_ONE_MONTH = 60 * 60 * 24 * 30;
var VARY_HEADER = "RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Router-Segment-Prefetch, Next-Url";
var NEXT_SEGMENT_PREFETCH_HEADER = "next-router-segment-prefetch";
var NEXT_PRERENDER_HEADER = "x-nextjs-prerender";
var NEXT_POSTPONED_HEADER = "x-nextjs-postponed";
var MIDDLEWARE_SET_COOKIE_HEADER = "x-middleware-set-cookie";
function getCachedResponseHeaders(headers) {
  const result = {};
  for (const [key, value] of Object.entries(headers ?? {})) {
    if (value === void 0 || key.toLowerCase() === MIDDLEWARE_SET_COOKIE_HEADER) {
      continue;
    }
    result[key] = value;
  }
  return result;
}
async function computeCacheControl(path3, body, host, revalidate, lastModified, isStaleFromTagCache = false, revalidationPath = path3, revalidationKey = path3) {
  let finalRevalidate = CACHE_ONE_YEAR;
  const existingRoute = Object.entries(PrerenderManifest?.routes ?? {}).find((p) => p[0] === path3)?.[1];
  if (revalidate === void 0 && existingRoute) {
    finalRevalidate = existingRoute.initialRevalidateSeconds === false ? CACHE_ONE_YEAR : existingRoute.initialRevalidateSeconds;
  } else if (revalidate !== void 0) {
    finalRevalidate = revalidate === false ? CACHE_ONE_YEAR : revalidate;
  }
  const age = Math.round((Date.now() - (lastModified ?? 0)) / 1e3);
  const hash = (str) => createHash3("md5").update(str).digest("hex");
  const etag = `"${hash(body)}"`;
  if (revalidate === 0) {
    return {
      [CACHE_CONTROL_HEADER]: NO_STORE_CACHE_CONTROL,
      [OPEN_NEXT_CACHE_HEADER]: "ERROR",
      etag
    };
  }
  const isSSG = finalRevalidate === CACHE_ONE_YEAR;
  const remainingTtl = Math.max(finalRevalidate - age, 1);
  const isStaleFromTime = !isSSG && remainingTtl === 1;
  const isStale2 = isStaleFromTime || isStaleFromTagCache;
  if (!isSSG || isStaleFromTagCache) {
    const sMaxAge = isStaleFromTagCache ? 1 : remainingTtl;
    debug("sMaxAge", {
      finalRevalidate,
      age,
      lastModified,
      revalidate,
      isStaleFromTagCache
    });
    if (isStale2) {
      let url = NextConfig.trailingSlash && revalidationPath !== "/" ? `${revalidationPath}/` : revalidationPath;
      if (NextConfig.basePath) {
        url = `${NextConfig.basePath}${url}`;
      }
      await globalThis.queue.send({
        MessageBody: {
          host,
          url,
          eTag: etag,
          lastModified: lastModified ?? Date.now()
        },
        MessageDeduplicationId: hash(`${revalidationKey}-${lastModified}-${etag}`),
        MessageGroupId: generateMessageGroupId(revalidationKey)
      });
    }
    return {
      [CACHE_CONTROL_HEADER]: `s-maxage=${sMaxAge}, stale-while-revalidate=${CACHE_ONE_MONTH}`,
      [OPEN_NEXT_CACHE_HEADER]: isStale2 ? "STALE" : "HIT",
      etag
    };
  }
  return {
    [CACHE_CONTROL_HEADER]: `s-maxage=${CACHE_ONE_YEAR}, stale-while-revalidate=${CACHE_ONE_MONTH}`,
    [OPEN_NEXT_CACHE_HEADER]: "HIT",
    etag
  };
}
function getBodyForAppRouter(event, cachedValue) {
  if (cachedValue.type !== "app") {
    throw new Error("getBodyForAppRouter called with non-app cache value");
  }
  const segmentHeader = event.headers[NEXT_SEGMENT_PREFETCH_HEADER];
  if (typeof segmentHeader === "string" && cachedValue.segmentData) {
    if (Object.hasOwn(cachedValue.segmentData, segmentHeader)) {
      return {
        body: cachedValue.segmentData[segmentHeader],
        additionalHeaders: {
          [NEXT_PRERENDER_HEADER]: "1",
          [NEXT_POSTPONED_HEADER]: "2"
        }
      };
    }
    return void 0;
  }
  if (cachedValue.rsc === void 0) {
    return void 0;
  }
  return { body: cachedValue.rsc, additionalHeaders: {} };
}
async function generateResult(event, localizedPath, cachedValue, lastModified, isStaleFromTagCache = false, cacheKey = localizedPath, revalidationPath = localizedPath) {
  debug("Returning result from experimental cache");
  let body;
  let type = "application/octet-stream";
  let isDataRequest = false;
  let additionalHeaders = {};
  if (cachedValue.type === "app") {
    isDataRequest = event.headers.rsc === "1";
    if (isDataRequest) {
      const appRouterResult = getBodyForAppRouter(event, cachedValue);
      body = appRouterResult?.body;
      additionalHeaders = appRouterResult?.additionalHeaders ?? {};
    } else {
      body = cachedValue.html;
    }
    type = isDataRequest ? "text/x-component" : "text/html; charset=utf-8";
  } else if (cachedValue.type === "page") {
    isDataRequest = Boolean(event.query.__nextDataReq);
    body = isDataRequest ? JSON.stringify(cachedValue.json) : cachedValue.html;
    type = isDataRequest ? "application/json" : "text/html; charset=utf-8";
  } else {
    throw new Error("generateResult called with unsupported cache value type, only 'app' and 'page' are supported");
  }
  if (body === void 0) {
    debug("Missing body in the cache entry, falling back to the server");
    return void 0;
  }
  const cacheControl = await computeCacheControl(localizedPath, body, event.headers.host, cachedValue.revalidate, lastModified, isStaleFromTagCache, revalidationPath, cacheKey);
  const statusCode = computeStatusCode(event.rewriteStatusCode, cachedValue.meta?.status);
  const headers = {
    ...cacheControl,
    "content-type": type,
    ...getCachedResponseHeaders(cachedValue.meta?.headers),
    vary: VARY_HEADER,
    ...additionalHeaders
  };
  fixCacheControlForError(headers, statusCode);
  return {
    type: "core",
    statusCode,
    body: toReadableStream(body, false),
    isBase64Encoded: false,
    headers
  };
}
function computeStatusCode(rewriteStatusCode, cachedStatusCode) {
  if (cachedStatusCode !== void 0 && cachedStatusCode !== 200) {
    return cachedStatusCode;
  }
  return rewriteStatusCode ?? cachedStatusCode ?? 200;
}
var routeCacheManifests;
function getRouteCacheManifests() {
  routeCacheManifests ??= {
    prerenderManifest: {
      routes: PrerenderManifest?.routes ?? {},
      dynamicRoutes: PrerenderManifest?.dynamicRoutes ?? {}
    },
    appPaths: Object.keys(AppPathsManifest ?? {}),
    pagesManifest: PagesManifest ?? {},
    locales: NextConfig.i18n?.locales
  };
  return routeCacheManifests;
}
function getCacheKey(event, localizedPath, resolvedRoutes) {
  if (!useRouteCacheKeys(globalThis.nextVersion)) {
    const isISR = Object.keys(PrerenderManifest?.routes ?? {}).includes(localizedPath) || Object.values(PrerenderManifest?.dynamicRoutes ?? {}).some((dr) => new RegExp(dr.routeRegex).test(localizedPath));
    if (!isISR)
      return void 0;
    return localizedPath === "/" ? "/index" : localizedPath;
  }
  const manifests = getRouteCacheManifests();
  if (Object.hasOwn(manifests.prerenderManifest.routes, localizedPath)) {
    const manifestKey = getPrerenderRouteCacheKey(localizedPath, manifests);
    const selectedRoute = resolvedRoutes?.[0];
    if (resolvedRoutes && !selectedRoute)
      return void 0;
    if (!selectedRoute)
      return manifestKey;
    const selectedOwner = getRouteCacheOwner(selectedRoute.route, manifests);
    if (!selectedOwner)
      return void 0;
    const selectedKey = getRouteCacheKey(localizedPath, selectedOwner);
    return selectedKey === manifestKey ? manifestKey : void 0;
  }
  const dynamicRoute = resolvedRoutes ? resolvedRoutes[0] : dynamicRouteMatcher(event.rawPath)[0];
  const dynamicPrerender = dynamicRoute ? manifests.prerenderManifest.dynamicRoutes[dynamicRoute.route] : void 0;
  if (!dynamicRoute || !dynamicPrerender || dynamicPrerender.fallback !== null) {
    return void 0;
  }
  const owner = getRouteCacheOwner(dynamicRoute.route, manifests);
  return owner ? getRouteCacheKey(getDynamicRouteCachePathname(localizedPath, manifests.locales), owner) : void 0;
}
async function cacheInterceptor(event, resolvedRoutes) {
  if (Boolean(event.headers["next-action"]) || Boolean(event.headers[PRERENDER_REVALIDATE_HEADER]))
    return event;
  if (event.method !== "GET" && event.method !== "HEAD")
    return event;
  const cookies = event.headers.cookie || "";
  const hasPreviewData = cookies.includes("__prerender_bypass") || cookies.includes("__next_preview_data");
  if (hasPreviewData) {
    debug("Preview mode detected, passing through to handler");
    return event;
  }
  const basePath = NextConfig.basePath;
  const pathWithoutBasePath = !basePath ? event.rawPath : event.rawPath === basePath ? "/" : event.rawPath.startsWith(`${basePath}/`) ? event.rawPath.slice(basePath.length) : event.rawPath;
  let localizedPath = localizePath({ ...event, rawPath: pathWithoutBasePath });
  localizedPath = localizedPath.replace(/\/$/, "");
  const revalidationPath = localizedPath || "/";
  try {
    localizedPath = decodePathParams(localizedPath) || "/";
  } catch {
    return event;
  }
  debug("Checking cache for", localizedPath, PrerenderManifest);
  const cacheKey = getCacheKey(event, localizedPath, resolvedRoutes);
  debug("cacheKey", cacheKey);
  if (cacheKey) {
    try {
      const cachedData = await globalThis.incrementalCache.get(cacheKey);
      debug("cached data in interceptor", cachedData);
      if (!cachedData?.value) {
        return event;
      }
      const tags = getTagsFromValue(cachedData.value);
      if (cachedData.value?.type === "app" || cachedData.value?.type === "route") {
        const _hasBeenRevalidated = cachedData.shouldBypassTagCache ? false : await hasBeenRevalidated(cacheKey, tags, cachedData);
        if (_hasBeenRevalidated) {
          return event;
        }
      }
      const _isStale = cachedData.shouldBypassTagCache ? false : await isStale(cacheKey, tags, cachedData.lastModified ?? Date.now());
      const host = event.headers.host;
      switch (cachedData?.value?.type) {
        case "app":
        case "page": {
          const result = await generateResult(event, localizedPath, cachedData.value, cachedData.lastModified, _isStale, cacheKey, revalidationPath);
          return result ?? event;
        }
        case "redirect": {
          const cacheControl = await computeCacheControl(localizedPath, "", host, cachedData.value.revalidate, cachedData.lastModified, _isStale, revalidationPath, cacheKey);
          return {
            type: "core",
            statusCode: cachedData.value.meta?.status ?? 307,
            body: emptyReadableStream(),
            headers: {
              ...getCachedResponseHeaders(cachedData.value.meta?.headers),
              ...cacheControl
            },
            isBase64Encoded: false
          };
        }
        case "route": {
          const cacheControl = await computeCacheControl(localizedPath, cachedData.value.body, host, cachedData.value.revalidate, cachedData.lastModified, _isStale, revalidationPath, cacheKey);
          const isBinary = isBinaryContentType(String(cachedData.value.meta?.headers?.["content-type"]));
          const statusCode = computeStatusCode(event.rewriteStatusCode, cachedData.value.meta?.status);
          const headers = {
            ...cacheControl,
            ...getCachedResponseHeaders(cachedData.value.meta?.headers),
            vary: VARY_HEADER
          };
          fixCacheControlForError(headers, statusCode);
          return {
            type: "core",
            statusCode,
            body: toReadableStream(cachedData.value.body, isBinary),
            headers,
            isBase64Encoded: isBinary
          };
        }
        default:
          return event;
      }
    } catch (e) {
      debug("Error while fetching cache", e);
      return event;
    }
  }
  return event;
}

// node_modules/path-to-regexp/dist.es2015/index.js
function lexer(str) {
  var tokens = [];
  var i = 0;
  while (i < str.length) {
    var char = str[i];
    if (char === "*" || char === "+" || char === "?") {
      tokens.push({ type: "MODIFIER", index: i, value: str[i++] });
      continue;
    }
    if (char === "\\") {
      tokens.push({ type: "ESCAPED_CHAR", index: i++, value: str[i++] });
      continue;
    }
    if (char === "{") {
      tokens.push({ type: "OPEN", index: i, value: str[i++] });
      continue;
    }
    if (char === "}") {
      tokens.push({ type: "CLOSE", index: i, value: str[i++] });
      continue;
    }
    if (char === ":") {
      var name = "";
      var j = i + 1;
      while (j < str.length) {
        var code = str.charCodeAt(j);
        if (
          // `0-9`
          code >= 48 && code <= 57 || // `A-Z`
          code >= 65 && code <= 90 || // `a-z`
          code >= 97 && code <= 122 || // `_`
          code === 95
        ) {
          name += str[j++];
          continue;
        }
        break;
      }
      if (!name)
        throw new TypeError("Missing parameter name at ".concat(i));
      tokens.push({ type: "NAME", index: i, value: name });
      i = j;
      continue;
    }
    if (char === "(") {
      var count = 1;
      var pattern = "";
      var j = i + 1;
      if (str[j] === "?") {
        throw new TypeError('Pattern cannot start with "?" at '.concat(j));
      }
      while (j < str.length) {
        if (str[j] === "\\") {
          pattern += str[j++] + str[j++];
          continue;
        }
        if (str[j] === ")") {
          count--;
          if (count === 0) {
            j++;
            break;
          }
        } else if (str[j] === "(") {
          count++;
          if (str[j + 1] !== "?") {
            throw new TypeError("Capturing groups are not allowed at ".concat(j));
          }
        }
        pattern += str[j++];
      }
      if (count)
        throw new TypeError("Unbalanced pattern at ".concat(i));
      if (!pattern)
        throw new TypeError("Missing pattern at ".concat(i));
      tokens.push({ type: "PATTERN", index: i, value: pattern });
      i = j;
      continue;
    }
    tokens.push({ type: "CHAR", index: i, value: str[i++] });
  }
  tokens.push({ type: "END", index: i, value: "" });
  return tokens;
}
function parse2(str, options) {
  if (options === void 0) {
    options = {};
  }
  var tokens = lexer(str);
  var _a = options.prefixes, prefixes = _a === void 0 ? "./" : _a, _b = options.delimiter, delimiter = _b === void 0 ? "/#?" : _b;
  var result = [];
  var key = 0;
  var i = 0;
  var path3 = "";
  var tryConsume = function(type) {
    if (i < tokens.length && tokens[i].type === type)
      return tokens[i++].value;
  };
  var mustConsume = function(type) {
    var value2 = tryConsume(type);
    if (value2 !== void 0)
      return value2;
    var _a2 = tokens[i], nextType = _a2.type, index = _a2.index;
    throw new TypeError("Unexpected ".concat(nextType, " at ").concat(index, ", expected ").concat(type));
  };
  var consumeText = function() {
    var result2 = "";
    var value2;
    while (value2 = tryConsume("CHAR") || tryConsume("ESCAPED_CHAR")) {
      result2 += value2;
    }
    return result2;
  };
  var isSafe = function(value2) {
    for (var _i = 0, delimiter_1 = delimiter; _i < delimiter_1.length; _i++) {
      var char2 = delimiter_1[_i];
      if (value2.indexOf(char2) > -1)
        return true;
    }
    return false;
  };
  var safePattern = function(prefix2) {
    var prev = result[result.length - 1];
    var prevText = prefix2 || (prev && typeof prev === "string" ? prev : "");
    if (prev && !prevText) {
      throw new TypeError('Must have text between two parameters, missing text after "'.concat(prev.name, '"'));
    }
    if (!prevText || isSafe(prevText))
      return "[^".concat(escapeString(delimiter), "]+?");
    return "(?:(?!".concat(escapeString(prevText), ")[^").concat(escapeString(delimiter), "])+?");
  };
  while (i < tokens.length) {
    var char = tryConsume("CHAR");
    var name = tryConsume("NAME");
    var pattern = tryConsume("PATTERN");
    if (name || pattern) {
      var prefix = char || "";
      if (prefixes.indexOf(prefix) === -1) {
        path3 += prefix;
        prefix = "";
      }
      if (path3) {
        result.push(path3);
        path3 = "";
      }
      result.push({
        name: name || key++,
        prefix,
        suffix: "",
        pattern: pattern || safePattern(prefix),
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    var value = char || tryConsume("ESCAPED_CHAR");
    if (value) {
      path3 += value;
      continue;
    }
    if (path3) {
      result.push(path3);
      path3 = "";
    }
    var open = tryConsume("OPEN");
    if (open) {
      var prefix = consumeText();
      var name_1 = tryConsume("NAME") || "";
      var pattern_1 = tryConsume("PATTERN") || "";
      var suffix = consumeText();
      mustConsume("CLOSE");
      result.push({
        name: name_1 || (pattern_1 ? key++ : ""),
        pattern: name_1 && !pattern_1 ? safePattern(prefix) : pattern_1,
        prefix,
        suffix,
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    mustConsume("END");
  }
  return result;
}
function compile(str, options) {
  return tokensToFunction(parse2(str, options), options);
}
function tokensToFunction(tokens, options) {
  if (options === void 0) {
    options = {};
  }
  var reFlags = flags(options);
  var _a = options.encode, encode = _a === void 0 ? function(x) {
    return x;
  } : _a, _b = options.validate, validate = _b === void 0 ? true : _b;
  var matches = tokens.map(function(token) {
    if (typeof token === "object") {
      return new RegExp("^(?:".concat(token.pattern, ")$"), reFlags);
    }
  });
  return function(data) {
    var path3 = "";
    for (var i = 0; i < tokens.length; i++) {
      var token = tokens[i];
      if (typeof token === "string") {
        path3 += token;
        continue;
      }
      var value = data ? data[token.name] : void 0;
      var optional = token.modifier === "?" || token.modifier === "*";
      var repeat = token.modifier === "*" || token.modifier === "+";
      if (Array.isArray(value)) {
        if (!repeat) {
          throw new TypeError('Expected "'.concat(token.name, '" to not repeat, but got an array'));
        }
        if (value.length === 0) {
          if (optional)
            continue;
          throw new TypeError('Expected "'.concat(token.name, '" to not be empty'));
        }
        for (var j = 0; j < value.length; j++) {
          var segment = encode(value[j], token);
          if (validate && !matches[i].test(segment)) {
            throw new TypeError('Expected all "'.concat(token.name, '" to match "').concat(token.pattern, '", but got "').concat(segment, '"'));
          }
          path3 += token.prefix + segment + token.suffix;
        }
        continue;
      }
      if (typeof value === "string" || typeof value === "number") {
        var segment = encode(String(value), token);
        if (validate && !matches[i].test(segment)) {
          throw new TypeError('Expected "'.concat(token.name, '" to match "').concat(token.pattern, '", but got "').concat(segment, '"'));
        }
        path3 += token.prefix + segment + token.suffix;
        continue;
      }
      if (optional)
        continue;
      var typeOfMessage = repeat ? "an array" : "a string";
      throw new TypeError('Expected "'.concat(token.name, '" to be ').concat(typeOfMessage));
    }
    return path3;
  };
}
function match(str, options) {
  var keys = [];
  var re = pathToRegexp(str, keys, options);
  return regexpToFunction(re, keys, options);
}
function regexpToFunction(re, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.decode, decode = _a === void 0 ? function(x) {
    return x;
  } : _a;
  return function(pathname) {
    var m = re.exec(pathname);
    if (!m)
      return false;
    var path3 = m[0], index = m.index;
    var params = /* @__PURE__ */ Object.create(null);
    var _loop_1 = function(i2) {
      if (m[i2] === void 0)
        return "continue";
      var key = keys[i2 - 1];
      if (key.modifier === "*" || key.modifier === "+") {
        params[key.name] = m[i2].split(key.prefix + key.suffix).map(function(value) {
          return decode(value, key);
        });
      } else {
        params[key.name] = decode(m[i2], key);
      }
    };
    for (var i = 1; i < m.length; i++) {
      _loop_1(i);
    }
    return { path: path3, index, params };
  };
}
function escapeString(str) {
  return str.replace(/([.+*?=^!:${}()[\]|/\\])/g, "\\$1");
}
function flags(options) {
  return options && options.sensitive ? "" : "i";
}
function regexpToRegexp(path3, keys) {
  if (!keys)
    return path3;
  var groupsRegex = /\((?:\?<(.*?)>)?(?!\?)/g;
  var index = 0;
  var execResult = groupsRegex.exec(path3.source);
  while (execResult) {
    keys.push({
      // Use parenthesized substring match if available, index otherwise
      name: execResult[1] || index++,
      prefix: "",
      suffix: "",
      modifier: "",
      pattern: ""
    });
    execResult = groupsRegex.exec(path3.source);
  }
  return path3;
}
function arrayToRegexp(paths, keys, options) {
  var parts = paths.map(function(path3) {
    return pathToRegexp(path3, keys, options).source;
  });
  return new RegExp("(?:".concat(parts.join("|"), ")"), flags(options));
}
function stringToRegexp(path3, keys, options) {
  return tokensToRegexp(parse2(path3, options), keys, options);
}
function tokensToRegexp(tokens, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.strict, strict = _a === void 0 ? false : _a, _b = options.start, start = _b === void 0 ? true : _b, _c = options.end, end = _c === void 0 ? true : _c, _d = options.encode, encode = _d === void 0 ? function(x) {
    return x;
  } : _d, _e = options.delimiter, delimiter = _e === void 0 ? "/#?" : _e, _f = options.endsWith, endsWith = _f === void 0 ? "" : _f;
  var endsWithRe = "[".concat(escapeString(endsWith), "]|$");
  var delimiterRe = "[".concat(escapeString(delimiter), "]");
  var route = start ? "^" : "";
  for (var _i = 0, tokens_1 = tokens; _i < tokens_1.length; _i++) {
    var token = tokens_1[_i];
    if (typeof token === "string") {
      route += escapeString(encode(token));
    } else {
      var prefix = escapeString(encode(token.prefix));
      var suffix = escapeString(encode(token.suffix));
      if (token.pattern) {
        if (keys)
          keys.push(token);
        if (prefix || suffix) {
          if (token.modifier === "+" || token.modifier === "*") {
            var mod7 = token.modifier === "*" ? "?" : "";
            route += "(?:".concat(prefix, "((?:").concat(token.pattern, ")(?:").concat(suffix).concat(prefix, "(?:").concat(token.pattern, "))*)").concat(suffix, ")").concat(mod7);
          } else {
            route += "(?:".concat(prefix, "(").concat(token.pattern, ")").concat(suffix, ")").concat(token.modifier);
          }
        } else {
          if (token.modifier === "+" || token.modifier === "*") {
            throw new TypeError('Can not repeat "'.concat(token.name, '" without a prefix and suffix'));
          }
          route += "(".concat(token.pattern, ")").concat(token.modifier);
        }
      } else {
        route += "(?:".concat(prefix).concat(suffix, ")").concat(token.modifier);
      }
    }
  }
  if (end) {
    if (!strict)
      route += "".concat(delimiterRe, "?");
    route += !options.endsWith ? "$" : "(?=".concat(endsWithRe, ")");
  } else {
    var endToken = tokens[tokens.length - 1];
    var isEndDelimited = typeof endToken === "string" ? delimiterRe.indexOf(endToken[endToken.length - 1]) > -1 : endToken === void 0;
    if (!strict) {
      route += "(?:".concat(delimiterRe, "(?=").concat(endsWithRe, "))?");
    }
    if (!isEndDelimited) {
      route += "(?=".concat(delimiterRe, "|").concat(endsWithRe, ")");
    }
  }
  return new RegExp(route, flags(options));
}
function pathToRegexp(path3, keys, options) {
  if (path3 instanceof RegExp)
    return regexpToRegexp(path3, keys);
  if (Array.isArray(path3))
    return arrayToRegexp(path3, keys, options);
  return stringToRegexp(path3, keys, options);
}

// node_modules/@opennextjs/aws/dist/core/routing/matcher.js
init_stream();
init_logger();
var compiledRegExps = /* @__PURE__ */ new Map();
function getCompiledRegExp(pattern, flags2 = "") {
  const key = `/${pattern}/${flags2}`;
  let regExp = compiledRegExps.get(key);
  if (!regExp) {
    regExp = new RegExp(pattern, flags2);
    compiledRegExps.set(key, regExp);
  }
  regExp.lastIndex = 0;
  return regExp;
}
function matchHasValue(value, pattern) {
  if (!value)
    return false;
  if (!pattern)
    return true;
  const candidate = Array.isArray(value) ? value.at(-1) : value;
  return candidate !== void 0 && getCompiledRegExp(`^${pattern}$`).test(candidate);
}
function getHostname(headers) {
  return headers.host?.split(":", 1)[0].toLowerCase();
}
function getSafeParamName(name) {
  return name.replaceAll(/[^a-zA-Z]/g, "");
}
var routeHasMatcher = (headers, cookies, query) => (redirect) => {
  switch (redirect.type) {
    case "header":
      return matchHasValue(headers[redirect.key.toLowerCase()], redirect.value);
    case "cookie":
      return matchHasValue(cookies[redirect.key], redirect.value);
    case "query":
      return matchHasValue(query[redirect.key], redirect.value);
    case "host":
      return matchHasValue(getHostname(headers), redirect.value);
    default:
      return false;
  }
};
function checkHas(matcher, has, inverted = false) {
  return has ? has.reduce((acc, cur) => {
    if (acc === false)
      return false;
    return inverted ? !matcher(cur) : matcher(cur);
  }, true) : true;
}
var getParamsFromSource = (source) => (value) => {
  debug("value", value);
  const _match = source(value);
  return _match ? _match.params : {};
};
var computeParamHas = (headers, cookies, query) => (has) => {
  if (!has.value) {
    let key;
    let value;
    switch (has.type) {
      case "header":
        key = has.key.toLowerCase();
        value = headers[key];
        break;
      case "cookie":
        key = has.key;
        value = cookies[key];
        break;
      case "query":
        key = has.key;
        value = query[key];
        break;
      case "host":
        return {};
    }
    return value ? { [getSafeParamName(key)]: value } : {};
  }
  const matcher = getCompiledRegExp(`^${has.value}$`);
  const fromSource = (value, implicitKey) => {
    const matches = value.match(matcher);
    if (matches?.groups)
      return matches.groups;
    return implicitKey && matches?.[0] ? { [implicitKey]: matches[0] } : {};
  };
  switch (has.type) {
    case "header":
      return fromSource(headers[has.key.toLowerCase()] ?? "");
    case "cookie":
      return fromSource(cookies[has.key] ?? "");
    case "query":
      return fromSource(Array.isArray(query[has.key]) ? query[has.key].at(-1) ?? "" : query[has.key] ?? "");
    case "host":
      return fromSource(getHostname(headers) ?? "", "host");
  }
};
function compileNonPath(value, params) {
  if (!value.includes(":"))
    return value;
  let compiledValue = value;
  for (const key of Object.keys(params)) {
    if (!compiledValue.includes(`:${key}`))
      continue;
    const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    compiledValue = compiledValue.replace(getCompiledRegExp(`:${escapedKey}\\*`, "g"), `:${key}--ESCAPED_PARAM_ASTERISKS`).replace(getCompiledRegExp(`:${escapedKey}\\?`, "g"), `:${key}--ESCAPED_PARAM_QUESTION`).replace(getCompiledRegExp(`:${escapedKey}\\+`, "g"), `:${key}--ESCAPED_PARAM_PLUS`).replace(getCompiledRegExp(`:${escapedKey}(?!\\w)`, "g"), `--ESCAPED_PARAM_COLON${key}`);
  }
  compiledValue = compiledValue.replace(/(:|\*|\?|\+|\(|\)|\{|\})/g, "\\$1").replaceAll("--ESCAPED_PARAM_PLUS", "+").replaceAll("--ESCAPED_PARAM_COLON", ":").replaceAll("--ESCAPED_PARAM_QUESTION", "?").replaceAll("--ESCAPED_PARAM_ASTERISKS", "*");
  return compile(`/${compiledValue}`, { validate: false })(params).slice(1);
}
function compileQueryString(queryString, params) {
  return queryString.split("&").map((part) => {
    const separator = part.indexOf("=");
    if (separator === -1)
      return part;
    const key = part.slice(0, separator + 1);
    return `${key}${compileNonPath(part.slice(separator + 1), params)}`;
  }).join("&");
}
function getNextConfigHeaders(event, configHeaders) {
  if (!configHeaders) {
    return {};
  }
  const matcher = routeHasMatcher(event.headers, event.cookies, event.query);
  const computeHas = computeParamHas(event.headers, event.cookies, event.query);
  const requestHeaders = {};
  const localizedRawPath = localizePath(event);
  for (const { headers, has, missing, regex, source, locale } of configHeaders) {
    const path3 = locale === false ? event.rawPath : localizedRawPath;
    if (getCompiledRegExp(regex).test(path3) && checkHas(matcher, has) && checkHas(matcher, missing, true)) {
      const fromSource = match(source);
      const _match = fromSource(path3);
      const params = {
        ..._match ? _match.params : {},
        ...has?.reduce((acc, cur) => {
          return Object.assign(acc, computeHas(cur));
        }, {})
      };
      const hasParams = Object.keys(params).length > 0;
      headers.forEach((h) => {
        try {
          const key = hasParams ? compileNonPath(h.key, params) : h.key;
          const value = hasParams ? compileNonPath(h.value, params) : h.value;
          requestHeaders[key.toLowerCase()] = value;
        } catch {
          debug(`Error matching header ${h.key} with value ${h.value}`);
          requestHeaders[h.key.toLowerCase()] = h.value;
        }
      });
    }
  }
  return requestHeaders;
}
function handleRewrites(event, rewrites, appendParamsToQuery = true) {
  const { rawPath, headers, query, cookies, url } = event;
  const localizedRawPath = localizePath(event);
  const matcher = routeHasMatcher(headers, cookies, query);
  const computeHas = computeParamHas(headers, cookies, query);
  const rewrite = rewrites.find((route) => {
    const path3 = route.locale === false ? rawPath : localizedRawPath;
    return getCompiledRegExp(route.regex).test(path3) && checkHas(matcher, route.has) && checkHas(matcher, route.missing, true);
  });
  let finalQuery = query;
  let rewrittenUrl = url;
  const isExternalRewrite = isExternal(rewrite?.destination);
  debug("isExternalRewrite", isExternalRewrite);
  if (rewrite) {
    const { pathname, protocol, hostname, queryString, hash } = getUrlParts(rewrite.destination, isExternalRewrite);
    const pathToUse = rewrite.locale === false ? rawPath : localizedRawPath;
    debug("urlParts", { pathname, protocol, hostname, queryString, hash });
    const compileOptions = { validate: false };
    const toDestinationPath = compile(escapeRegex(pathname, { isPath: true }), compileOptions);
    const toDestinationHost = compile(escapeRegex(hostname).replace(/:(\d+)$/, "\\:$1"), { ...compileOptions, encode: encodeURIComponent });
    const params = {
      // params for the source
      ...getParamsFromSource(match(escapeRegex(rewrite.source, { isPath: true })))(pathToUse),
      // params for the has
      ...rewrite.has?.reduce((acc, cur) => {
        return Object.assign(acc, computeHas(cur));
      }, {})
    };
    const isUsingParams = Object.keys(params).length > 0;
    const queryParams = Object.fromEntries(Object.entries(params).filter(([key]) => key !== "nextInternalLocale"));
    const destinationParams = [
      ...parse2(escapeRegex(`${pathname}${hash}`, { isPath: true })),
      ...hostname ? parse2(escapeRegex(hostname).replace(/:(\d+)$/, "\\:$1")) : []
    ].flatMap((token) => typeof token === "string" ? [] : [String(token.name)]);
    let rewrittenQuery = queryString;
    let rewrittenHost = hostname;
    let rewrittenHash = hash;
    let rewrittenPath = unescapeRegex(toDestinationPath(params));
    if (pathname.startsWith("/") && !rewrittenPath.startsWith("/")) {
      rewrittenPath = `/${rewrittenPath}`;
    }
    if (isUsingParams) {
      rewrittenHost = unescapeRegex(toDestinationHost(params));
      rewrittenQuery = compileQueryString(queryString, params);
      rewrittenHash = compileNonPath(hash, params);
    }
    if (NextConfig.i18n && !isExternalRewrite) {
      const strippedPathLocale = rewrittenPath.replace(getCompiledRegExp(`^/(${NextConfig.i18n.locales.join("|")})`), "");
      if (strippedPathLocale.startsWith("/api/")) {
        rewrittenPath = strippedPathLocale;
      }
    }
    rewrittenUrl = isExternalRewrite ? `${protocol}//${rewrittenHost}${rewrittenPath}` : new URL(rewrittenPath, event.url).href;
    const destinationQuery = convertFromQueryString(rewrittenQuery);
    finalQuery = {
      ...query,
      ...!appendParamsToQuery || Object.keys(queryParams).some((key) => destinationParams.includes(key)) ? {} : queryParams,
      ...destinationQuery
    };
    rewrittenUrl += convertToQueryString(finalQuery);
    rewrittenUrl += rewrittenHash;
    debug("rewrittenUrl", { rewrittenUrl, finalQuery, isUsingParams });
  }
  return {
    internalEvent: {
      ...event,
      query: finalQuery,
      rawPath: new URL(rewrittenUrl).pathname,
      url: rewrittenUrl
    },
    __rewrite: rewrite,
    isExternalRewrite
  };
}
function handleBeforeFilesRewrites(event, rewrites) {
  let result = {
    internalEvent: event,
    __rewrite: void 0,
    isExternalRewrite: false
  };
  for (const rewrite of rewrites) {
    const rewriteResult = handleRewrites(result.internalEvent, [rewrite]);
    if (!rewriteResult.__rewrite)
      continue;
    result = rewriteResult;
    if (result.isExternalRewrite)
      break;
  }
  return result;
}
function handleRepeatedSlashRedirect(event) {
  if (event.rawPath.match(/(\\|\/\/)/)) {
    return {
      type: event.type,
      statusCode: 308,
      headers: {
        Location: normalizeRepeatedSlashes(new URL(event.url))
      },
      body: emptyReadableStream(),
      isBase64Encoded: false
    };
  }
  return false;
}
function handleTrailingSlashRedirect(event) {
  const url = new URL(event.rawPath, "http://localhost");
  if (
    // Someone is trying to redirect to a different origin, let's not do that
    url.host !== "localhost" || NextConfig.skipTrailingSlashRedirect
  ) {
    return false;
  }
  const emptyBody = emptyReadableStream();
  if (NextConfig.trailingSlash && // Data requests (`/_next/data/<buildId>/*.json`) are never redirected, as with Next.js.
  // The header is set by `fixDataPage`, a client supplied value is removed by the routing handler.
  // The `__nextDataReq` query parameter can not be used as it is set by the client.
  event.headers["x-nextjs-data"] !== "1" && !event.rawPath.endsWith("/") && !event.rawPath.match(/[\w-]+\.[\w]+$/g)) {
    const headersLocation = event.url.split("?");
    return {
      type: event.type,
      statusCode: 308,
      headers: {
        Location: `${headersLocation[0]}/${headersLocation[1] ? `?${headersLocation[1]}` : ""}`
      },
      body: emptyBody,
      isBase64Encoded: false
    };
  }
  if (!NextConfig.trailingSlash && event.rawPath.endsWith("/") && event.rawPath !== "/") {
    const headersLocation = event.url.split("?");
    return {
      type: event.type,
      statusCode: 308,
      headers: {
        Location: `${headersLocation[0].replace(/\/$/, "")}${headersLocation[1] ? `?${headersLocation[1]}` : ""}`
      },
      body: emptyBody,
      isBase64Encoded: false
    };
  }
  return false;
}
function handleRedirects(event, redirects) {
  const repeatedSlashRedirect = handleRepeatedSlashRedirect(event);
  if (repeatedSlashRedirect)
    return repeatedSlashRedirect;
  const trailingSlashRedirect = handleTrailingSlashRedirect(event);
  if (trailingSlashRedirect)
    return trailingSlashRedirect;
  const localeRedirect = handleLocaleRedirect(event);
  if (localeRedirect)
    return localeRedirect;
  const { internalEvent, __rewrite } = handleRewrites(event, redirects.filter((r) => !r.internal), false);
  if (__rewrite && !__rewrite.internal) {
    return {
      type: event.type,
      statusCode: __rewrite.statusCode ?? 308,
      headers: {
        Location: internalEvent.url
      },
      body: emptyReadableStream(),
      isBase64Encoded: false
    };
  }
}
function fixDataPage(internalEvent, buildId) {
  const { rawPath, query } = internalEvent;
  const basePath = NextConfig.basePath ?? "";
  const dataPattern = `${basePath}/_next/data/${buildId}`;
  if (rawPath.startsWith("/_next/data") && !rawPath.startsWith(dataPattern)) {
    return {
      type: internalEvent.type,
      statusCode: 404,
      body: toReadableStream("{}"),
      headers: {
        "Content-Type": "application/json"
      },
      isBase64Encoded: false
    };
  }
  if (rawPath.startsWith(dataPattern) && rawPath.endsWith(".json")) {
    const newPath = `${basePath}${rawPath.slice(dataPattern.length, -".json".length).replace(/^\/index$/, "/")}`;
    query.__nextDataReq = "1";
    return {
      ...internalEvent,
      rawPath: newPath,
      query,
      headers: {
        ...internalEvent.headers,
        "x-nextjs-data": "1"
      },
      url: new URL(`${newPath}${convertToQueryString(query)}`, internalEvent.url).href
    };
  }
  return internalEvent;
}
function handleFallbackFalse(internalEvent, prerenderManifest) {
  const { rawPath } = internalEvent;
  const { dynamicRoutes = {}, routes = {} } = prerenderManifest ?? {};
  const prerenderedFallbackRoutes = Object.entries(dynamicRoutes).filter(([, { fallback }]) => fallback === false);
  const routeFallback = prerenderedFallbackRoutes.some(([, { routeRegex }]) => getCompiledRegExp(routeRegex).test(rawPath));
  const locales = NextConfig.i18n?.locales;
  const routesAlreadyHaveLocale = locales?.includes(rawPath.split("/")[1]) || // If we don't use locales, we don't need to add the default locale
  locales === void 0;
  let localizedPath = routesAlreadyHaveLocale ? rawPath : `/${NextConfig.i18n?.defaultLocale}${rawPath}`;
  if (
    // Not if localizedPath is "/" tho, because that would not make it find `isPregenerated` below since it would be try to match an empty string.
    localizedPath !== "/" && NextConfig.trailingSlash && localizedPath.endsWith("/")
  ) {
    localizedPath = localizedPath.slice(0, -1);
  }
  const matchedStaticRoute = staticRouteMatcher(localizedPath);
  const prerenderedFallbackRoutesName = prerenderedFallbackRoutes.map(([name]) => name);
  const matchedDynamicRoute = dynamicRouteMatcher(localizedPath).filter(({ route }) => !prerenderedFallbackRoutesName.includes(route));
  let isPregenerated = false;
  try {
    isPregenerated = Object.hasOwn(routes, decodePathParams(localizedPath));
  } catch {
  }
  if (routeFallback && !isPregenerated && matchedStaticRoute.length === 0 && matchedDynamicRoute.length === 0) {
    return {
      event: {
        ...internalEvent,
        rawPath: "/404",
        url: constructNextUrl(internalEvent.url, "/404"),
        headers: {
          ...internalEvent.headers,
          "x-invoke-status": "404"
        }
      },
      isISR: false
    };
  }
  return {
    event: internalEvent,
    isISR: routeFallback || isPregenerated
  };
}

// node_modules/@opennextjs/aws/dist/core/routing/middleware.js
init_util();
init_stream();
init_utils();
var middlewareManifest = MiddlewareManifest;
var functionsConfigManifest = FunctionsConfigManifest;
var middleMatch = getMiddlewareMatch(middlewareManifest, functionsConfigManifest);
var REDIRECTS = /* @__PURE__ */ new Set([301, 302, 303, 307, 308]);
var MIDDLEWARE_SET_COOKIE_HEADER2 = "x-middleware-set-cookie";
function defaultMiddlewareLoader() {
  return Promise.resolve().then(() => (init_nodeMiddlewareHandler(), nodeMiddlewareHandler_exports));
}
async function handleMiddleware(internalEvent, initialSearch, middlewareLoader = defaultMiddlewareLoader) {
  const headers = internalEvent.headers;
  if (headers[ISR_HEADER] && headers[PRERENDER_REVALIDATE_HEADER] === PrerenderManifest?.preview?.previewModeId)
    return internalEvent;
  const normalizedPath = localizePath(internalEvent);
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(normalizedPath);
  } catch {
  }
  const hasMatch = middleMatch.some((r) => r.test(normalizedPath) || decodedPath !== void 0 && r.test(decodedPath));
  if (!hasMatch)
    return internalEvent;
  const initialUrl = new URL(normalizedPath, internalEvent.url);
  initialUrl.search = initialSearch;
  const url = initialUrl.href;
  const middleware = await middlewareLoader();
  const result = await middleware.default({
    // `geo` is pre Next 15.
    geo: {
      // The city name is percent-encoded.
      // See https://github.com/vercel/vercel/blob/4cb6143/packages/functions/src/headers.ts#L94C19-L94C37
      city: decodeURIComponent(headers["x-open-next-city"]),
      country: headers["x-open-next-country"],
      region: headers["x-open-next-region"],
      latitude: headers["x-open-next-latitude"],
      longitude: headers["x-open-next-longitude"]
    },
    headers,
    method: internalEvent.method || "GET",
    nextConfig: {
      basePath: NextConfig.basePath,
      i18n: NextConfig.i18n,
      trailingSlash: NextConfig.trailingSlash
    },
    url,
    body: convertBodyToReadableStream(internalEvent.method, internalEvent.body)
  });
  const statusCode = result.status;
  const responseHeaders = result.headers;
  const reqHeaders = {};
  const resHeaders = {};
  let middlewareSetCookie;
  const filteredHeaders = [
    "x-middleware-override-headers",
    "x-middleware-next",
    "x-middleware-rewrite",
    "x-middleware-redirect",
    "x-middleware-refresh",
    // We need to drop `content-encoding` because it will be decoded
    "content-encoding"
  ];
  const xMiddlewareKey = "x-middleware-request-";
  responseHeaders.forEach((value, key) => {
    const normalizedKey = key.toLowerCase();
    if (normalizedKey.startsWith(xMiddlewareKey)) {
      const k = normalizedKey.substring(xMiddlewareKey.length);
      reqHeaders[k] = value;
    } else {
      if (filteredHeaders.includes(normalizedKey))
        return;
      if (normalizedKey === MIDDLEWARE_SET_COOKIE_HEADER2) {
        middlewareSetCookie = value;
        return;
      }
      if (normalizedKey === "set-cookie")
        return;
      if (REDIRECTS.has(statusCode) && normalizedKey === "location") {
        resHeaders[normalizedKey] = normalizeLocationHeader(value, internalEvent.url);
      } else {
        resHeaders[normalizedKey] = value;
      }
    }
  });
  const setCookies = responseHeaders.getSetCookie().flatMap((maybeCompoundCookie) => parseSetCookieHeader(maybeCompoundCookie));
  if (setCookies.length > 0) {
    resHeaders["set-cookie"] = setCookies;
  }
  const overrideHeaders = responseHeaders.get("x-middleware-override-headers");
  const overriddenHeaders = overrideHeaders === null ? void 0 : new Set(overrideHeaders.split(",").map((key) => key.trim().toLowerCase()));
  const newHeaders = Object.fromEntries([...Object.entries(internalEvent.headers), ...Object.entries(reqHeaders)].map(([key, value]) => [key.toLowerCase(), value]).filter(([key]) => !overriddenHeaders || overriddenHeaders.has(key)));
  if (middlewareSetCookie !== void 0) {
    newHeaders[MIDDLEWARE_SET_COOKIE_HEADER2] = middlewareSetCookie;
  }
  const rewriteUrl = responseHeaders.get("x-middleware-rewrite");
  let isExternalRewrite = false;
  let middlewareQuery = internalEvent.query;
  let newUrl = internalEvent.url;
  if (rewriteUrl) {
    newUrl = rewriteUrl;
    if (isExternal(newUrl, internalEvent.headers.host)) {
      isExternalRewrite = true;
    } else {
      const rewriteUrlObject = new URL(rewriteUrl);
      middlewareQuery = getQueryFromSearchParams(rewriteUrlObject.searchParams);
      if ("__nextDataReq" in internalEvent.query) {
        middlewareQuery.__nextDataReq = internalEvent.query.__nextDataReq;
      }
    }
  }
  if (!rewriteUrl && !responseHeaders.get("x-middleware-next")) {
    const body = result.body ?? emptyReadableStream();
    return {
      type: internalEvent.type,
      statusCode,
      headers: resHeaders,
      body,
      isBase64Encoded: false
    };
  }
  return {
    responseHeaders: resHeaders,
    url: newUrl,
    rawPath: new URL(newUrl).pathname,
    type: internalEvent.type,
    headers: newHeaders,
    body: internalEvent.body,
    method: internalEvent.method,
    query: middlewareQuery,
    cookies: internalEvent.cookies,
    remoteAddress: internalEvent.remoteAddress,
    isExternalRewrite,
    rewriteStatusCode: rewriteUrl && !isExternalRewrite ? statusCode : void 0
  };
}

// node_modules/@opennextjs/aws/dist/core/routing/routeParamPlaceholder.js
var PLACEHOLDER_REGEX = /\[\[\.\.\.[^\]]+\]\]|\[(?:\.\.\.)?[^\]]+\]/g;
var OPENING_BRACKET_REGEX = /\[|%5b/i;
function hasRouteParamPlaceholder(pathname) {
  if (!OPENING_BRACKET_REGEX.test(pathname)) {
    return false;
  }
  const placeholders = new Set(dynamicRouteMatcher(pathname).filter(({ type }) => type === "app").flatMap(({ route }) => route.match(PLACEHOLDER_REGEX) ?? []));
  return placeholders.size > 0 && pathname.split("/").some((segment) => placeholders.has(safeDecode(segment)));
}
function safeDecode(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return "";
  }
}

// node_modules/@opennextjs/aws/dist/core/routingHandler.js
var MIDDLEWARE_HEADER_PREFIX = "x-middleware-response-";
var MIDDLEWARE_HEADER_PREFIX_LEN = MIDDLEWARE_HEADER_PREFIX.length;
var INTERNAL_HEADER_PREFIX = "x-opennext-";
var NEXT_CONFIG_HEADER_PREFIX = `${INTERNAL_HEADER_PREFIX}next-config-response-`;
var NEXT_CONFIG_HEADER_PREFIX_LEN = NEXT_CONFIG_HEADER_PREFIX.length;
var INTERNAL_HEADER_INITIAL_URL = `${INTERNAL_HEADER_PREFIX}initial-url`;
var INTERNAL_HEADER_LOCALE = `${INTERNAL_HEADER_PREFIX}locale`;
var INTERNAL_HEADER_RESOLVED_ROUTES = `${INTERNAL_HEADER_PREFIX}resolved-routes`;
var INTERNAL_HEADER_REWRITE_STATUS_CODE = `${INTERNAL_HEADER_PREFIX}rewrite-status-code`;
var INTERNAL_EVENT_REQUEST_ID = `${INTERNAL_HEADER_PREFIX}request-id`;
var geoHeaderToNextHeader = {
  "x-open-next-city": "x-vercel-ip-city",
  "x-open-next-country": "x-vercel-ip-country",
  "x-open-next-region": "x-vercel-ip-country-region",
  "x-open-next-latitude": "x-vercel-ip-latitude",
  "x-open-next-longitude": "x-vercel-ip-longitude"
};
var NEXT_INTERNAL_HEADERS = [
  "x-middleware-rewrite",
  "x-middleware-redirect",
  "x-middleware-set-cookie",
  "x-middleware-skip",
  "x-middleware-override-headers",
  "x-middleware-next",
  "x-now-route-matches",
  "x-matched-path",
  "x-nextjs-data",
  "x-next-resume-state-length",
  "next-resume"
];
function applyResponseHeaders(eventOrResult, nextConfigHeaders, middlewareHeaders) {
  const isResult = isInternalResult(eventOrResult);
  const headers = eventOrResult.headers;
  const addHeaders = (source, keyPrefix) => {
    for (const [key, value] of Object.entries(source)) {
      if (value) {
        headers[keyPrefix + key] = Array.isArray(value) ? value.join(",") : value;
      }
    }
  };
  addHeaders(middlewareHeaders, isResult ? "" : MIDDLEWARE_HEADER_PREFIX);
  addHeaders(nextConfigHeaders, isResult ? "" : NEXT_CONFIG_HEADER_PREFIX);
}
async function routingHandler(event, { assetResolver }) {
  try {
    for (const [openNextGeoName, nextGeoName] of Object.entries(geoHeaderToNextHeader)) {
      const value = event.headers[openNextGeoName];
      if (value) {
        event.headers[nextGeoName] = value;
      }
    }
    for (const key of Object.keys(event.headers)) {
      const lowerCaseKey = key.toLowerCase();
      if (lowerCaseKey.startsWith(INTERNAL_HEADER_PREFIX) || lowerCaseKey.startsWith(MIDDLEWARE_HEADER_PREFIX) || NEXT_INTERNAL_HEADERS.includes(lowerCaseKey)) {
        delete event.headers[key];
      }
    }
    let nextConfigHeaders = getNextConfigHeaders(event, ConfigHeaders);
    let eventOrResult = fixDataPage(event, BuildId);
    if (isInternalResult(eventOrResult)) {
      return eventOrResult;
    }
    const redirect = handleRedirects(eventOrResult, RoutesManifest.redirects);
    if (redirect) {
      redirect.headers.Location = normalizeLocationHeader(redirect.headers.Location, event.url, true);
      debug("redirect", redirect);
      return redirect;
    }
    const middlewareEventOrResult = await handleMiddleware(
      eventOrResult,
      // We need to pass the initial search without any decoding
      // TODO: we'd need to refactor InternalEvent to include the initial querystring directly
      // Should be done in another PR because it is a breaking change
      new URL(event.url).search
    );
    if (isInternalResult(middlewareEventOrResult)) {
      return middlewareEventOrResult;
    }
    const middlewareHeadersPrioritized = globalThis.openNextConfig.dangerous?.middlewareHeadersOverrideNextConfigHeaders ?? false;
    const middlewareHeaders = middlewareEventOrResult.responseHeaders ?? {};
    if (middlewareHeadersPrioritized) {
      nextConfigHeaders = Object.fromEntries(Object.entries(nextConfigHeaders).filter(([key]) => !Object.hasOwn(middlewareHeaders, key)));
    }
    let isExternalRewrite = middlewareEventOrResult.isExternalRewrite ?? false;
    eventOrResult = middlewareEventOrResult;
    if (!isExternalRewrite) {
      const beforeRewrite = handleBeforeFilesRewrites(eventOrResult, RoutesManifest.rewrites.beforeFiles);
      eventOrResult = beforeRewrite.internalEvent;
      isExternalRewrite = beforeRewrite.isExternalRewrite;
      if (!isExternalRewrite) {
        const assetResult = await assetResolver?.maybeGetAssetResult?.(eventOrResult);
        if (assetResult) {
          applyResponseHeaders(assetResult, nextConfigHeaders, middlewareHeaders);
          return assetResult;
        }
      }
    }
    const foundStaticRoute = staticRouteMatcher(eventOrResult.rawPath);
    const isStaticRoute = !isExternalRewrite && foundStaticRoute.length > 0;
    if (!(isStaticRoute || isExternalRewrite)) {
      const afterRewrite = handleRewrites(eventOrResult, RoutesManifest.rewrites.afterFiles);
      eventOrResult = afterRewrite.internalEvent;
      isExternalRewrite = afterRewrite.isExternalRewrite;
    }
    let isISR = false;
    if (!isExternalRewrite) {
      const fallbackResult = handleFallbackFalse(eventOrResult, PrerenderManifest);
      eventOrResult = fallbackResult.event;
      isISR = fallbackResult.isISR;
    }
    const foundDynamicRoute = dynamicRouteMatcher(eventOrResult.rawPath);
    const isDynamicRoute = !isExternalRewrite && foundDynamicRoute.length > 0;
    if (!(isDynamicRoute || isStaticRoute || isExternalRewrite)) {
      const fallbackRewrites = handleRewrites(eventOrResult, RoutesManifest.rewrites.fallback);
      eventOrResult = fallbackRewrites.internalEvent;
      isExternalRewrite = fallbackRewrites.isExternalRewrite;
    }
    const isNextImageRoute = eventOrResult.rawPath.startsWith("/_next/image");
    const isRouteFoundBeforeAllRewrites = isStaticRoute || isDynamicRoute || isExternalRewrite;
    let resolvedRoutes = [
      ...staticRouteMatcher(eventOrResult.rawPath),
      ...dynamicRouteMatcher(eventOrResult.rawPath)
    ];
    if (!(isRouteFoundBeforeAllRewrites || isNextImageRoute || // We need to check again once all rewrites have been applied
    staticRouteMatcher(eventOrResult.rawPath).length > 0 || dynamicRouteMatcher(eventOrResult.rawPath).length > 0) || // Next.js versions before 16.4.5 treat a param whose value is its placeholder (e.g. `[slug]`) as unresolved.
    // Next.js receives both the rawPath and the URL pathname, which is normalized (e.g. dot segments).
    !isExternalRewrite && [eventOrResult.rawPath, new URL(eventOrResult.url).pathname].some(hasRouteParamPlaceholder)) {
      resolvedRoutes = [];
      eventOrResult = {
        ...eventOrResult,
        rawPath: "/404",
        url: constructNextUrl(eventOrResult.url, "/404"),
        headers: {
          ...eventOrResult.headers,
          "x-middleware-response-cache-control": NO_STORE_CACHE_CONTROL
        }
      };
    }
    if (globalThis.openNextConfig.dangerous?.enableCacheInterception && !isExternalRewrite && !isInternalResult(eventOrResult)) {
      debug("Cache interception enabled");
      eventOrResult = await cacheInterceptor(eventOrResult, resolvedRoutes);
      if (isInternalResult(eventOrResult)) {
        applyResponseHeaders(eventOrResult, nextConfigHeaders, middlewareHeaders);
        return eventOrResult;
      }
    }
    applyResponseHeaders(eventOrResult, nextConfigHeaders, middlewareHeaders);
    debug("resolvedRoutes", resolvedRoutes);
    return {
      internalEvent: eventOrResult,
      isExternalRewrite,
      origin: false,
      isISR,
      resolvedRoutes,
      initialURL: event.url,
      locale: NextConfig.i18n ? detectLocale(eventOrResult, NextConfig.i18n) : void 0,
      rewriteStatusCode: middlewareEventOrResult.rewriteStatusCode
    };
  } catch (e) {
    error("Error in routingHandler", e);
    return {
      internalEvent: {
        type: "core",
        method: "GET",
        rawPath: "/500",
        url: constructNextUrl(event.url, "/500"),
        headers: {
          ...event.headers
        },
        query: event.query,
        cookies: event.cookies,
        remoteAddress: event.remoteAddress
      },
      isExternalRewrite: false,
      origin: false,
      isISR: false,
      resolvedRoutes: [],
      initialURL: event.url,
      locale: NextConfig.i18n ? detectLocale(event, NextConfig.i18n) : void 0
    };
  }
}
function isInternalResult(eventOrResult) {
  return eventOrResult != null && "statusCode" in eventOrResult;
}

// node_modules/@opennextjs/aws/dist/adapters/middleware.js
globalThis.internalFetch = fetch;
globalThis.__openNextAls = new AsyncLocalStorage();
var defaultHandler = async (internalEvent, options) => {
  const middlewareConfig = globalThis.openNextConfig.middleware;
  const originResolver = await resolveOriginResolver(middlewareConfig?.originResolver);
  const externalRequestProxy = await resolveProxyRequest(middlewareConfig?.override?.proxyExternalRequest);
  const assetResolver = await resolveAssetResolver(middlewareConfig?.assetResolver);
  globalThis.tagCache = await resolveTagCache(middlewareConfig?.override?.tagCache);
  globalThis.queue = await resolveQueue(middlewareConfig?.override?.queue);
  globalThis.incrementalCache = await resolveIncrementalCache(middlewareConfig?.override?.incrementalCache);
  const requestId = Math.random().toString(36);
  return runWithOpenNextRequestContext({
    isISRRevalidation: internalEvent.headers[ISR_HEADER] === "1",
    waitUntil: options?.waitUntil,
    requestId
  }, async () => {
    const result = await routingHandler(internalEvent, { assetResolver });
    if ("internalEvent" in result) {
      debug("Middleware intercepted event", internalEvent);
      if (!result.isExternalRewrite) {
        const origin = await originResolver.resolve(result.internalEvent.rawPath);
        return {
          type: "middleware",
          internalEvent: {
            ...result.internalEvent,
            headers: {
              ...result.internalEvent.headers,
              [INTERNAL_HEADER_INITIAL_URL]: internalEvent.url,
              [INTERNAL_HEADER_RESOLVED_ROUTES]: JSON.stringify(result.resolvedRoutes),
              [INTERNAL_EVENT_REQUEST_ID]: requestId,
              [INTERNAL_HEADER_REWRITE_STATUS_CODE]: String(result.rewriteStatusCode)
            }
          },
          isExternalRewrite: result.isExternalRewrite,
          origin,
          isISR: result.isISR,
          initialURL: result.initialURL,
          resolvedRoutes: result.resolvedRoutes
        };
      }
      try {
        return externalRequestProxy.proxy(result.internalEvent);
      } catch (e) {
        error("External request failed.", e);
        return {
          type: "middleware",
          internalEvent: {
            ...result.internalEvent,
            headers: {
              ...result.internalEvent.headers,
              [INTERNAL_EVENT_REQUEST_ID]: requestId
            },
            rawPath: "/500",
            url: constructNextUrl(result.internalEvent.url, "/500"),
            method: "GET"
          },
          // On error we need to rewrite to the 500 page which is an internal rewrite
          isExternalRewrite: false,
          origin: false,
          isISR: result.isISR,
          initialURL: result.internalEvent.url,
          resolvedRoutes: [{ route: "/500", type: "page" }]
        };
      }
    }
    if (process.env.OPEN_NEXT_REQUEST_ID_HEADER || globalThis.openNextDebug) {
      result.headers[INTERNAL_EVENT_REQUEST_ID] = requestId;
    }
    debug("Middleware response", result);
    return result;
  });
};
var handler2 = await createGenericHandler({
  handler: defaultHandler,
  type: "middleware"
});
var middleware_default = {
  fetch: handler2
};
export {
  middleware_default as default,
  handler2 as handler
};
