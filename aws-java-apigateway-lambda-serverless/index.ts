import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";

// Ruta a tu ZIP generado por Quarkus
const zipPath = "lambda-quarkus/target/function.zip";  // O el path correspondiente en tu build

// 1. IAM Role para Lambda
const lambdaRole = new aws.iam.Role("lambdaRole", {
    assumeRolePolicy: aws.iam.assumeRolePolicyForPrincipal({ Service: "lambda.amazonaws.com" }),
});

new aws.iam.RolePolicyAttachment("lambdaRoleAttachment", {
    role: lambdaRole.name,
    policyArn: "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole",
});

// 2. Lambda Function usando Quarkus HTTP Lambda
const lambdaFunction = new aws.lambda.Function("lambdaFunction", {
    runtime: "provided.al2", // o "provided" para Amazon Linux 1, mejor usa provided.al2
    handler: "io.quarkus.amazon.lambda.runtime.QuarkusStreamHandler::handleRequest",
    code: new pulumi.asset.FileArchive(zipPath),
    role: lambdaRole.arn,
    environment: {
        variables: {
            DISABLE_SIGNAL_HANDLERS: "true",
        },
    },
});

// 3. API Gateway REST API
const api = new aws.apigateway.RestApi("api", {
    name: "quarkus-lambda-http-api",
});

// 4. Proxy resource: /{proxy+}
const proxyResource = new aws.apigateway.Resource("proxyResource", {
    restApi: api.id,
    parentId: api.rootResourceId,
    pathPart: "{proxy+}",
});

// 5. ANY method
const proxyMethod = new aws.apigateway.Method("proxyMethod", {
    restApi: api.id,
    resourceId: proxyResource.id,
    httpMethod: "ANY",
    authorization: "NONE",
    requestParameters: {
        "method.request.path.proxy": true,
    },
});

// 6. Integración Lambda Proxy
const lambdaIntegration = new aws.apigateway.Integration("lambdaIntegration", {
    restApi: api.id,
    resourceId: proxyResource.id,
    httpMethod: proxyMethod.httpMethod,
    integrationHttpMethod: "POST",
    type: "AWS_PROXY",
    uri: pulumi.interpolate`arn:aws:apigateway:${aws.config.region}:lambda:path/2015-03-31/functions/${lambdaFunction.arn}/invocations`,
}, { dependsOn: [lambdaFunction] });


// 7. Permitir API Gateway -> Lambda
const lambdaPermission = new aws.lambda.Permission("apiGatewayPermission", {
    action: "lambda:InvokeFunction",
    function: lambdaFunction.name,
    principal: "apigateway.amazonaws.com",
    sourceArn: pulumi.interpolate`${api.executionArn}/*/*/*`,
});

// 8. Despliegue y stage
const deployment = new aws.apigateway.Deployment("apiDeployment", {
    restApi: api.id,
    triggers: {
        redeployment: lambdaFunction.arn, // redeploy if Lambda changes
    },
}, { dependsOn: [lambdaIntegration] });

const stage = new aws.apigateway.Stage("apiStage", {
    restApi: api.id,
    deployment: deployment.id,
    stageName: "prod",
});

// 9. Exportar la URL base de tu API
export const url = pulumi.interpolate`https://${api.id}.execute-api.${aws.config.region}.amazonaws.com/${stage.stageName}/echo/testroute`;

export const functionName = lambdaFunction.name;
export const functionArn = lambdaFunction.arn;
