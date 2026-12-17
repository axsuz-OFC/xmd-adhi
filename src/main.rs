use whatsapp_rust::prelude::*;
use whatsapp_rust::pair_code::PairCodeOptions;
use whatsapp_rust::waproto::whatsapp::device_props::PlatformType;
use std::io::{self, Write};
use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::Mutex;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    // බහු-පරිශීලක session ගබඩාව: අංකය → Client
    let clients: Arc<Mutex<HashMap<String, Client>>> = Arc::new(Mutex::new(HashMap::new()));

    loop {
        // Terminal එකෙන් අංකය ඇතුළත් කරන්න
        print!("📱 අංකය ඇතුළත් කරන්න (රට code සමඟ, උදා: 94704536039): ");
        io::stdout().flush()?;

        let mut phone_number = String::new();
        io::stdin().read_line(&mut phone_number)?;
        let phone_number = phone_number.trim().to_string();

        if phone_number.is_empty() {
            println!("❌ අංකය හිස් විය නොහැක");
            continue;
        }

        // අංකය දැනටමත් සම්බන්ධ වී ඇත්දැයි පරීක්ෂා කරන්න
        {
            let map = clients.lock().await;
            if map.contains_key(&phone_number) {
                println!("⚠️ මෙම අංකය දැනටමත් session එකක් ඇත");
                continue;
            }
        }

        // අංකයට අදාළ session ගබඩා ගොනුව
        let db_path = format!("session_{}.db", phone_number);
        let backend = SqliteStore::open(&db_path).await?;

        // Client නිර්මාණය කරන්න
        let client = Client::builder()
            .with_backend(backend)
            .with_device_props(
                Some("Linux".to_string()),   // Linked Devices හි LINUX ලෙස පෙන්වයි
                None,
                Some(PlatformType::Desktop),
            )
            .build()
            .await?;

        // Pairing code ඉල්ලන්න
        let options = PairCodeOptions {
            phone_number: phone_number.clone(),
            show_push_notification: true,
            custom_code: None, // අහඹු 8-අකුරු code උත්පාදනය කරයි
            ..Default::default()
        };

        match client.pair_with_code(options).await {
            Ok(code) => {
                println!("\n🔑 Pairing Code: {}\n", code);
                println!("📌 WhatsApp > Linked Devices > Link with phone number");
                println!("📌 ඉහත code එක ඇතුළත් කරන්න\n");

                // Client එක map එකට එකතු කරන්න
                clients.lock().await.insert(phone_number.clone(), client);
            }
            Err(e) => {
                println!("❌ Pairing code උත්පාදනය අසාර්ථක: {}", e);
            }
        }

        println!("--- ඊළඟ අංකය ඇතුළත් කරන්න ---\n");
    }
}