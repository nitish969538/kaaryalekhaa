# KaaryaLekhaa

To-do list and notes in one app. Type or speak in English, Hindi or Hinglish, and "Pay bill Friday 6pm" or "कल सुबह 9 बजे बैंक जाना है" becomes a task with its date and time. It is plain HTML and JavaScript with no build step. It works on one device without an account; connect a free Firebase project and your lists sync between your phone and computer.

## Put it on GitHub Pages

1. In this repository, open **Settings > Pages**.
2. Set the source to **Deploy from a branch**, pick `main` and `/ (root)`, and save.
3. After a minute or two the app is at <https://nitish969538.github.io/kaaryalekhaa/>.

On a phone, open that address in Chrome and choose **Add to Home screen** to install it. After the first visit it also works offline.

## Turn on sync

You do this once. Firebase sometimes moves its menus, so names may differ slightly.

1. **Create a project.** Go to <https://console.firebase.google.com>, create a project, and stay on the free Spark plan. Google Analytics is not needed. HisaabLekhaa and KaaryaLekhaa can share one project; see below.
2. **Turn on Google sign-in.** Open **Security > Authentication** (or **Build > Authentication**), then **Sign-in method**, enable **Google** and save.
3. **Allow your site.** In **Authentication > Settings > Authorized domains**, add `nitish969538.github.io`, without `https://` or `/kaaryalekhaa`.
4. **Create the database.** Open **Databases & Storage > Firestore** (or **Build > Firestore**) and create a database. Choose Standard edition if asked, keep the ID `(default)`, pick a location near you such as Mumbai (`asia-south1`), and start in **production mode**. The location cannot be changed later.
5. **Publish the rules.** In Firestore, open **Rules**, replace everything with the contents of `firestore.rules`, and publish. This step keeps each person's lists private.
6. **Copy the config.** In **Project settings > General > Your apps**, add a web app (`</>`). Copy the `const firebaseConfig = { ... };` block only, not the `import` lines.
7. **Paste it.** On GitHub, open `firebase-config.js`, edit it, replace the empty block with yours, and commit.

Then open the app and tap **Sign in to sync** at the top. Do the same on your other device with the same Google account. If you already have lists on a device, the app offers to move them to your account.

The config values are public by design and are not a password. The rules protect the data.

### Sharing one Firebase project with HisaabLekhaa

A project has only one set of rules, so publishing this file alone would remove HisaabLekhaa's rules and stop its sync. Keep HisaabLekhaa's rules and add this block inside them, just before the last two closing brackets:

```
    // KaaryaLekhaa: each signed-in person can reach only their own tasks and notes
    match /kaarya/{uid}/{list}/{id} {
      allow read, delete: if request.auth != null && request.auth.uid == uid;
      allow create, update: if request.auth != null && request.auth.uid == uid
        && list in ['tasks', 'notes']
        && request.resource.data.keys().size() < 40;
    }
```

Both apps can then use the same `firebaseConfig` block. The two share the free daily limit.

### Check it before real use

1. Sign in on your phone and computer, add a task on one and check it appears on the other.
2. Sign in with a second Google account and check it does not see your lists.

### If something goes wrong

| Message | Fix |
|---|---|
| Add ... to Authorized domains | Step 3 |
| Turn on Google sign-in | Step 2 |
| Firebase refused this | Step 5 |
| No **Sign in to sync** at the top | Step 7: check for a missing quote or comma |
| Sign-in window does not open or finish | Open the site in Chrome or Safari, not inside another app |

## Features

- Tasks from plain sentences: date, time, priority, tags, repeats and how long it takes
- Speaking, in English or Hindi, for tasks and longer notes
- **Today** plans your free hours, most important first, and says why
- Notes with search, tags and pins; summarise, tidy up, and pull tasks out of a note
- **Ask** searches your tasks and notes and shows the line it found
- Nine themes, light and dark
- Backup and restore as a file

## Good to know

- The smart features are fixed rules that run in your browser. There is no AI service and no cost. They can misread unusual sentences, so check the preview before pressing Add.
- Speaking works in browsers that offer it, such as Chrome, Edge and Safari. The browser may send the sound to its maker, such as Google, to turn it into text.
- The website cannot remind you or ring an alarm while it is closed. The separate Android app does that, but it does not sync with the website yet. Use **Download a backup** and **Restore a backup** to copy lists between them.
- Without sign-in, lists stay in that one browser. Clearing its data deletes them, so save a backup.
- If the same task is edited on two devices, the last one to reach Firebase wins.
- Whoever runs the Firebase project can see every synced task and note in its console. Tell other people this before they sign in. Anyone who finds the site can sign in and use some of your free quota, but cannot see your lists.

## Files

| File | Purpose |
|---|---|
| `index.html` | Layout and styles |
| `app.js` | Screens, saving and themes |
| `smart.js` | The rules that read sentences, plan the day and handle notes |
| `site.js`, `cloud-sdk.js` | Sign-in, sync and speaking on the website |
| `firebase-config.js` | Your Firebase project details |
| `firestore.rules` | Access rules to paste into Firebase |
| `sw.js` | Offline support |
| `manifest.webmanifest`, `icon.svg` | Home screen install |

When you change a file, new visitors get it at once. **Keep your own `firebase-config.js`** if you ever upload newer files over these.
