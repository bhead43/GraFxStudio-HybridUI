// Read cookie value, parse as JSON, use in studioUI config
const sessionCookie = JSON.parse(
    decodeURIComponent(document.cookie
        .split(';')
        .find(row => row.startsWith('session='))
        ?.split('=')[1]
    ));
console.log(JSON.stringify(sessionCookie));
let studioUISDK;

const token = sessionCookie.token;
const studioUIContainer = 'studio-ui-container';
const environmentBaseURL = sessionCookie.env_url;
const templateID = sessionCookie.doc_id;
const projectName = 'End User view';
// Hide the back button (this looks weird, ticket is open to update studioUI and make this not look as weird)
const uiOptions = {
    widgets: {
        downloadButton: {
            visible: true,
        },
        backButton: {
            visible: false
        },
    }
}
// nice to have: add actual refresh token logic, if logging in with id/secret then everything necessary is available for this
const refreshTokenAction = () => Promise.resolve(token);
// override function to always output using provided settings, and inject current date during output
//  - Note: with connector using localhost, outputs that try to use images should fail as the images can't be fetched serverside
const onProjectGetDownloadLink = async() => {
    const outputSettings = sessionCookie.output_settings_id;

    // Get current date
    const date = formatDate(new Date(Date.now()).toLocaleDateString());
    // Get current doc state
    const docJSON = (await window.StudioUISDK.document.getCurrentState()).parsedData;
    // just assuming we always use a PDF for this
    const outputURL = `${environmentBaseURL}/output/pdf`;
    const requestBody = {
        variables: [{"Date": date}],
        outputSettingsId: outputSettings,
        documentContent: docJSON
    };

    // Start output task
    const response = await fetch(outputURL, {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify(requestBody)
    });
    if(response.ok) {
        const taskID = (await response.json()).data.taskId;
        return await pollOutputTask(taskID);
    }

}

window.StudioUI.studioUILoaderConfig({
    selector: studioUIContainer,
    projectDownloadUrl: `${environmentBaseURL}/templates/${templateID}/download`,
    graFxStudioEnvironmentApiBaseUrl: environmentBaseURL,
    authToken: token,
    refreshTokenAction: refreshTokenAction,
    projectName: projectName,
    uiOptions: uiOptions,
    onProjectGetDownloadLink: onProjectGetDownloadLink,
    outputSettings: {pdf: true}
});

const setState = async () => {
    const input = document.getElementById("state").value;

    // set document "State Selector" value via SDK
    await window.StudioUISDK.variable.setValue(await getVariableID("State Selector"), input);

    // Get input state object, fill out providers from that
    // Add error handling here later for states not in the list
    const response = await fetch(`states/${input}`, {
        method: "GET"
    });
    const data = await response.json();

    await window.StudioUISDK.variable.setListVariable(await getVariableID("Insurance Providers"), data.providers);

    // TODO: set state image based on the input state, will need media connector set up for that   
}

const setLayout = async () => {
    const value = document.getElementById("layouts").value;

    // set document "Layout Selector" value via SDK
    await window.StudioUISDK.variable.setValue(await getVariableID("Layout Selector"), value);
}

const getVariableID = async (varName) => {
    return (await window.StudioUISDK.variable.getByName(varName)).parsedData.id;
}

const pollOutputTask = async(taskID) => {
    const statusURL = `${environmentBaseURL}/output/tasks/${taskID}`;
    let isPolling = true;
    let download;
    while(isPolling) {
        const response = await fetch(statusURL, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });
        if(response.ok) {
            // 202 means task still running
            if(response.status == 202) {
                await new Promise(r => setTimeout(r, 1000));
            }
            // 200 means task finished
            else if(response.status == 200) {
                isPolling = false;
                download = (await response.json()).links.download;
            }
            // anything else means task failed, break loop
            else {
                isPolling = false;
                return {
                    status: 500,
                    success: false,
                    parsedData: undefined,
                    data: undefined,
                    error: "Unexpected error during download",
                };
                return "TASK FAILED";
            }
        }
    }
    return {
        status: 200,
        success: true,
        parsedData: download,
        data: download,
        error: undefined,
    };
}

// stolen form stack overflow, just using toISOString() has date in UTC
const formatDate = date =>  {
    var d = new Date(date),
        month = '' + (d.getMonth() + 1),
        day = '' + d.getDate(),
        year = d.getFullYear();

    if (month.length < 2) 
        month = '0' + month;
    if (day.length < 2) 
        day = '0' + day;

    return [year, month, day].join('-');
}