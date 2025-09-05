package dev.rollerf;

import java.util.Map;

import javax.ws.rs.Consumes;
import javax.ws.rs.POST;
import javax.ws.rs.Path;
import javax.ws.rs.PathParam;
import javax.ws.rs.Produces;
import javax.ws.rs.core.MediaType;
import javax.ws.rs.core.Response;

@Path("/echo")
public class EchoResource {
    @POST
    @Path("/{route}")
    @Consumes(MediaType.APPLICATION_JSON)
    @Produces(MediaType.APPLICATION_JSON)
    public Response echo(@PathParam("route") String route, Map<String, Object> body) {
        System.out.println("Received body: " + body);

        return Response.ok(Map.of(
                "route", route,
                "affirmation", "Nice job, you've done it! :D",
                "requestBodyEcho", body)).build();
    }
}
