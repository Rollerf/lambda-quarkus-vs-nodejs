package dev.rollerf;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;

import javax.ws.rs.core.MediaType;

import org.junit.jupiter.api.Test;

import io.quarkus.test.junit.QuarkusTest;

@QuarkusTest
public class EchoResourceTest {

    @Test
    public void testEchoEndpoint() {
        String routeValue = "testroute";
        String inputBody = "{\"foo\":\"bar\"}";

        given()
                .contentType(MediaType.APPLICATION_JSON)
                .body(inputBody)
                .when()
                .post("/echo/{route}", routeValue)
                .then()
                .statusCode(200)
                .body("route", equalTo(routeValue))
                .body("affirmation", equalTo("Nice job, you've done it! :D"))
                .body("requestBodyEcho.foo", equalTo("bar"));
    }

}
