"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GraphQLController = void 0;
const graphql_1 = require("graphql");
const graphql_schema_1 = __importDefault(require("./graphql.schema"));
const graphql_resolver_1 = __importStar(require("./graphql.resolver"));
const middleware_1 = require("../../middleware");
class GraphQLController {
    createContext = async (req) => {
        const context = {};
        const authHeader = req.headers.authorization;
        if (!authHeader?.startsWith("Bearer ")) {
            context.authError = "Authentication required";
            return context;
        }
        const token = authHeader.split(" ")[1];
        if (!token) {
            context.authError = "Authentication required";
            return context;
        }
        try {
            const decoded = await (0, middleware_1.verifyAuthToken)(token);
            context.userId = decoded.userId;
        }
        catch {
            context.authError = "Invalid or expired token";
        }
        return context;
    };
    execute = async (req, res) => {
        const { query, variables, operationName } = req.body || {};
        if (typeof query !== "string") {
            return res
                .status(400)
                .json({ errors: [{ message: "GraphQL query is required." }] });
        }
        const context = await this.createContext(req);
        const result = await (0, graphql_1.graphql)({
            schema: graphql_schema_1.default,
            source: query,
            rootValue: graphql_resolver_1.default,
            contextValue: context,
            variableValues: variables,
            operationName,
            fieldResolver: graphql_resolver_1.fieldResolver,
        });
        return res.status(200).json(result);
    };
}
exports.GraphQLController = GraphQLController;
exports.default = new GraphQLController();
