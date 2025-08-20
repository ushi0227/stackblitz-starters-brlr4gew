var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => {
  __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
  return value;
};
var _a;
import * as dotenv from "dotenv";
import dotenv__default from "dotenv";
import express from "express";
import morgan from "morgan";
import helmet from "helmet";
import cors from "cors";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { existsSync } from "fs";
import * as JWT from "jsonwebtoken";
import axios from "axios";
import { ok, match, doesNotMatch } from "assert";
class ApiError extends Error {
  constructor({ statusCode = 500, message = "Internal Error", errorMessage, errorStack }) {
    super(message);
    this.statusCode = statusCode;
    this.message = message;
    this.details = errorMessage;
    this.errorStack = errorStack;
  }
}
class ConfigurationValidationError extends Error {
}
const findOktaDomainURL = "https://bit.ly/finding-okta-domain";
const findAuth0Issuer = "https://tinyurl.com/37th9n9h";
const findAppCredentialsURL = "https://bit.ly/finding-okta-app-credentials";
const assertIssuer = (issuer2, testing = {}) => {
  const isHttps = new RegExp("^https://");
  const copyMessage = "You can copy your domain from the management console Console. Follow these instructions to find it.Okta Customer Identity Cloud (formerly Auth0): " + findAuth0Issuer + "Okta Customer Identity Platform (formerly Okta CIAM): " + findOktaDomainURL;
  if (testing.disableHttpsCheck) {
    const httpsWarning = "Warning: HTTPS check is disabled. This allows for insecure configurations and is NOT recommended for production use.";
    console.warn(httpsWarning);
  }
  console.log("asserting issuer:", issuer2);
  ok(
    issuer2,
    new ConfigurationValidationError(
      "Your issuer URL is missing. " + copyMessage
    )
  );
  if (!testing.disableHttpsCheck) {
    match(
      issuer2,
      isHttps,
      new ConfigurationValidationError(
        `Your Okta URL must start with https. Current value: ${issuer2}. ${copyMessage}`
      )
    );
  }
  doesNotMatch(
    issuer2,
    /{yourOktaDomain}/,
    new ConfigurationValidationError(
      "Replace {yourOktaDomain} with your Okta domain. " + copyMessage
    )
  );
  doesNotMatch(
    issuer2,
    /-admin.(okta|oktapreview|okta-emea).com|manage./,
    new ConfigurationValidationError(
      `Your Okta domain should not contain \`-admin\` or \`manage\`. Current value: ${issuer2}. ${copyMessage}`
    )
  );
};
const assertClientId = (clientId2) => {
  const copyCredentialsMessage = `You can copy it from the Okta Developer Console in the details for the Application you created. Follow these instructions to find it: ${findAppCredentialsURL}`;
  console.log("asserting clientId:", clientId2);
  ok(
    clientId2,
    new ConfigurationValidationError(
      "Your client ID is missing. " + copyCredentialsMessage
    )
  );
  doesNotMatch(
    clientId2,
    /{clientId}/,
    new ConfigurationValidationError(
      "Replace {clientId} with the client ID of your Application. " + copyCredentialsMessage
    )
  );
};
class JwtVerifier {
  constructor(options = {}) {
    __publicField(this, "algorithms", ["RS256"]);
    var _a2, _b;
    assertIssuer(options == null ? void 0 : options.issuer, options == null ? void 0 : options.testing);
    if (options == null ? void 0 : options.clientId) {
      assertClientId(options == null ? void 0 : options.clientId);
    }
    this.claimsToAssert = (options == null ? void 0 : options.claimsToAssert) || {};
    this.issuer = options == null ? void 0 : options.issuer;
    this.url = ((_a2 = process.env) == null ? void 0 : _a2.JWT_VERIFY_URL) || "https://www.auth.rocks/api/verify";
    if (!this.url) {
      loadEnv({ override: true });
      this.url = (_b = process.env) == null ? void 0 : _b.JWT_VERIFY_URL;
      ok(this.url, "Unable to load url for verifier function!");
    }
  }
  /**
   * @param {string} tokenString
   * @param {import('./verifyJwt.js').JwtVerifierOptions} options
   * @returns
   */
  async verifyToken(tokenString, options) {
    var _a2, _b;
    const {
      issuer: issuer2 = this == null ? void 0 : this.issuer,
      algorithms = this == null ? void 0 : this.algorithms,
      audience: audience2 = this == null ? void 0 : this.audience,
      sub = this == null ? void 0 : this.sub,
      claimsToAssert = this == null ? void 0 : this.claimsToAssert,
      clientId: clientId2 = this == null ? void 0 : this.clientId,
      nonce = this == null ? void 0 : this.nonce,
      ...params
    } = options || {};
    const data = {
      issuer: issuer2,
      algorithms,
      audience: audience2,
      claimsToAssert,
      sub,
      clientId: clientId2,
      nonce,
      ...params
    };
    const reqOptions = {
      url: this.url,
      method: "POST",
      headers: {
        Authorization: `Bearer ${tokenString}`
      },
      data
    };
    const jwt = JWT.decode(tokenString);
    try {
      await axios(reqOptions);
      return jwt;
    } catch (error) {
      if (error == null ? void 0 : error.response) {
        throw new ApiError({
          ...(_a2 = error.response) == null ? void 0 : _a2.data,
          statusCode: (_b = error.response) == null ? void 0 : _b.status,
          message: "Unauthorized"
        });
      } else if (error == null ? void 0 : error.request) {
        console.log({ request: error.request });
        throw new Error(
          "No response from verification request. Please try again."
        );
      } else {
        if (error instanceof ApiError) {
          throw error;
        }
        throw new Error(error);
      }
    }
  }
}
const defaultAuthConfig = {
  cacheLocation: "localstorage",
  authorizationParams: {
    scope: "openid profile email"
  }
};
const config = {
  auth: {
    ...defaultAuthConfig,
    domain: "amber-clownfish-81319.cic-demo-platform.auth0app.com",
    clientId: "kuy0OlSO2eMkDOc0dQHedmay0POiLgny",
    // UNCOMMENT the following line to test the private API
    audience: ["api://authrocks/"]
  },
  app: {
    enableSilentAuth: false,
    port: 3e3
  },
  server: {
    permissions: "authRocks"
  }
};
const loadEnv$1 = (options) => {
  if (existsSync(".env.local")) {
    dotenv__default.config({ path: `.env.local`, ...options });
  }
  dotenv__default.config(options);
};
loadEnv$1();
const { auth: auth$1, server: server$1 } = config || {};
const {
  AUTH_CLIENT_ID: clientId = auth$1 == null ? void 0 : auth$1.clientId,
  AUTH_DOMAIN: domain = auth$1 == null ? void 0 : auth$1.domain,
  AUTH_ISSUER: ISSUER = auth$1 == null ? void 0 : auth$1.issuer,
  SERVER_AUDIENCE: AUDIENCE$1 = (server$1 == null ? void 0 : server$1.audience) || (auth$1 == null ? void 0 : auth$1.audience)
} = process.env;
const audience$1 = Array.isArray(AUDIENCE$1) ? AUDIENCE$1 : (AUDIENCE$1 == null ? void 0 : AUDIENCE$1.includes(", ")) ? AUDIENCE$1 == null ? void 0 : AUDIENCE$1.split(", ") : AUDIENCE$1 == null ? void 0 : AUDIENCE$1.split(",");
const issuer = ISSUER || domain.lastIndexOf("/") === domain.length - 1 ? "https://" + domain : "https://" + domain + "/";
const verifyJwt = (options) => {
  var _a2, _b;
  options = {
    issuer,
    clientId,
    ...options
  };
  if (audience$1 && (((_a2 = options == null ? void 0 : options.audience) == null ? void 0 : _a2.includes(null)) || ((_b = options == null ? void 0 : options.audience) == null ? void 0 : _b.includes(void 0)) || (options == null ? void 0 : options.audience) === false)) {
    options == null ? true : delete options.audience;
  }
  const verifier = new JwtVerifier(options);
  const verifyToken = async (req, res, next) => {
    var _a3, _b2, _c, _d;
    try {
      if ((req == null ? void 0 : req.method) === "OPTIONS" && req.get("access-control-request-headers")) {
        console.log("doing OPTIONS");
        const hasAuthInAccessControl = (_c = (_b2 = (_a3 = req.get("access-control-request-headers")) == null ? void 0 : _a3.split(",")) == null ? void 0 : _b2.map((header) => {
          var _a4;
          return (_a4 = header == null ? void 0 : header.trim()) == null ? void 0 : _a4.toLowerCase();
        })) == null ? void 0 : _c.includes("authorization");
        if (hasAuthInAccessControl) {
          return next();
        }
      }
      const authHeader = req.get("authorization");
      const match2 = (authHeader == null ? void 0 : authHeader.match(/Bearer (.+)/)) || [];
      if (match2.length < 1) {
        return res.status(401).send("Unable to parse `Authorization` header");
      }
      const accessToken = match2[1];
      req.jwt = await verifier.verifyToken(accessToken, {
        audience: options == null ? void 0 : options.audience
      });
      next();
    } catch (error) {
      const response = {
        success: false,
        message: error == null ? void 0 : error.message
      };
      if (error == null ? void 0 : error.message.includes("|")) {
        response.status = error.message.split("|")[0];
        response["errorDetails"] = JSON.parse(error.message.split("|")[1]);
        delete response.message;
      }
      if ((_d = error == null ? void 0 : error.details) == null ? void 0 : _d.includes("|")) {
        response.status = error.details.split("|")[0];
        response["errorDetails"] = error.details.split("|")[1];
      }
      res.status(401).json(response);
    }
  };
  return verifyToken;
};
const { SERVER_AUDIENCE: AUDIENCE = [] } = process.env;
const getAudience = (audience2 = AUDIENCE) => Array.isArray(audience2) ? audience2 : (audience2 == null ? void 0 : audience2.includes(", ")) ? audience2 == null ? void 0 : audience2.split(", ") : audience2 == null ? void 0 : audience2.split(",");
const loadEnv = (options) => {
  if (existsSync(".env.local")) {
    dotenv.config({ path: `.env.local`, ...options });
  }
  dotenv.config(options);
};
loadEnv();
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const { auth, server } = config || {};
const {
  SERVER_AUDIENCE: audience = (server == null ? void 0 : server.audience) ?? (auth == null ? void 0 : auth.audience) ?? ((_a = auth == null ? void 0 : auth.authorizationParams) == null ? void 0 : _a.audience) ?? "api://authrocks/",
  SERVER_AUTH_PERMISSIONS: AUTH_PERMISSIONS = (server == null ? void 0 : server.permissions) || "authRocks"
} = process.env;
const permissions = Array.isArray(AUTH_PERMISSIONS) ? AUTH_PERMISSIONS : AUTH_PERMISSIONS.split(" ");
const app = express();
app.use(cors({ origin: "*" }));
app.use(morgan("dev"));
app.use(helmet());
app.use(express.static(join(__dirname, "public")));
app.get("/api/public", (req, res) => {
  res.json({
    success: true,
    message: "This is the Public API. Anyone can request this response. Hooray!"
  });
});
app.get(
  "/api/private",
  verifyJwt({ audience: getAudience(audience) }),
  (req, res) => res.json({
    success: true,
    message: "This is the private API. Only special folk, indicated by the `audience` configuration, can access it. Awesome!"
  })
);
app.get(
  "/api/scoped",
  verifyJwt({ claimsToAssert: { "permissions.includes": permissions } }),
  (req, res) => res.json({
    success: true,
    message: "This is the scoped API. Only a valid access token with both the correct audience AND valid permissions has access. You did it!"
  })
);
const handler = app;
export {
  handler,
  loadEnv
};
