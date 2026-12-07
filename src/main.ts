import { 
    system, 
    CommandPermissionLevel, 
    CustomCommandParamType, 
    CustomCommandStatus,
    type CustomCommandOrigin,
    type CustomCommandResult, 
    world 
} from "@minecraft/server";

// BEEM
// Doesn't work yet. Microsoft | Mojang state this is beta API. Uncomment when fixed.
// const packSettings = world.getPackSettings();

let minutesInADay : number = 20;
let tickFloat: number = 0.0;

system.beforeEvents.startup.subscribe((event) => {
    const registry = event.customCommandRegistry;

    registry.registerEnum("beem:daynight_action", [
        "min_perday"
    ]);

    registry.registerCommand(
        {
            name: "beem:daynight",
            description: "Configure BEEM day|night cycle.",
            permissionLevel: CommandPermissionLevel.Admin,
            cheatsRequired: false,

            mandatoryParameters: [
                {
                    name: "beem:daynight_action",
                    type: CustomCommandParamType.Enum
                },
                {
                    name: "minutes",
                    type: CustomCommandParamType.Integer
                }
            ]
        },dayNightCommand
    );
});

function dayNightCommand(
    origin: CustomCommandOrigin,
    action: string,
    minutes: number
) : CustomCommandResult {
    // Early fail
    if (minutes < 1 || minutes > 240) {
        return {
            status: CustomCommandStatus.Failure,
            message: "BEEM can only run day/night cycles between 1 and 240 minutes."
        };
    }

    // Reset minutes in a day.
    minutesInADay = minutes;
    tickFloat = 0.0;
    
    // Return success to user.
    return {
        status: CustomCommandStatus.Success,
        message: `BEEM: Minutes per day changed to ${minutes} minutes.`
    };
}


world.afterEvents.worldLoad.subscribe(() => {
    // ------ Doesn't work yet. Uncomment when beta API fixed. 
    // Load settings from PackSettings
    // BEEMDayNight = packSettings["beem:day_night_cycle"] === true;
    // if (!BEEMDayNight) { return; }
    // const setting = packSettings["BEEM:minutes_in_a_day"];
    // if (typeof setting === "number") { minutesInADay = setting; }

    // Get overworld clock.
    let overworldClock : ReturnType<typeof world.getClock>;
    try {
        overworldClock = world.getClock("minecraft:overworld");
        //console.warn("[BEEM] Overworld clock found.");
    } catch (error) {
        console.error("[BEEM] Failed to acquire Overworld clock: ", error);
        return;
    }

    overworldClock.isPaused = true;

    // BEEM internal clock.
    system.runInterval(() => {
        tickFloat += 20 / minutesInADay;

        // Round tickFloat down in case of irrational number.
        const clockIncrement : number = Math.floor(tickFloat);

        if (clockIncrement > 0) { 
            overworldClock.time += clockIncrement;
            tickFloat -= clockIncrement; 
        }
    }, 1);

    console.warn ("[BEEM] Day | Night controller initialised.");
});