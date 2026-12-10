import { Request, Response } from "express";
import { graphql } from "graphql";
import schema from "./graphql.schema";
import resolvers, { fieldResolver, GraphQLContext } from "./graphql.resolver";
import { verifyAuthToken } from "../../middleware";

export class GraphQLController {
  createContext = async (req: Request): Promise<GraphQLContext> => {
    const context: GraphQLContext = {};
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
      const decoded = await verifyAuthToken(token);
      context.userId = decoded.userId;
    } catch {
      context.authError = "Invalid or expired token";
    }
    return context;
  };

  execute = async (req: Request, res: Response) => {
    const { query, variables, operationName } = req.body || {};
    if (typeof query !== "string") {
      return res
        .status(400)
        .json({ errors: [{ message: "GraphQL query is required." }] });
    }

    const context = await this.createContext(req);
    const result = await graphql({
      schema,
      source: query,
      rootValue: resolvers,
      contextValue: context,
      variableValues: variables,
      operationName,
      fieldResolver,
    });
    return res.status(200).json(result);
  };
}

export default new GraphQLController();
