import { Request, Response } from "express";
import { graphql } from "graphql";
import schema from "./graphql.schema";
import resolvers, { fieldResolver, GraphQLContext } from "./graphql.resolver";

export class GraphQLController {
  execute = async (req: Request, res: Response) => {
    const { query, variables, operationName } = req.body || {};
    if (typeof query !== "string") {
      return res
        .status(400)
        .json({ errors: [{ message: "GraphQL query is required." }] });
    }

    const context: GraphQLContext = { userId: req.user!.userId };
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
